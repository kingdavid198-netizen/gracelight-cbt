// Server routes for the Three Lives game. The server keeps the answers, lives and score.

const rules = require("./three-lives");
const { createGameSettingsStore, startProblem, subjectAllowed } = require("./game-settings");

const START_WINDOW_MS = 10 * 60 * 1000;
const START_LIMIT = 60; // new games per IP every 10 minutes (a school may share one IP)
const LEADERBOARD_DAYS = 7;

const GAME = "lives";

// The time per question this game started with (older games saved before the setting: the usual time).
function secondsFor(session) {
    return session.allowedSeconds || rules.QUESTION_SECONDS;
}


function registerThreeLivesRoutes(app, { gameSettings = createGameSettingsStore(), Question, GameSession, studentIdentity, databaseReady }) {
    const startBuckets = new Map();

    function allowStart(ip, now = Date.now()) {
        const recent = (startBuckets.get(ip) || []).filter(time => now - time < START_WINDOW_MS);
        if (recent.length >= START_LIMIT) {
            startBuckets.set(ip, recent);
            return false;
        }
        recent.push(now);
        startBuckets.set(ip, recent);
        if (startBuckets.size > 5000) startBuckets.clear();
        return true;
    }

    async function ready(res) {
        if (await databaseReady) return true;
        res.status(503).json({ success: false, message: "The game is unavailable right now. Please try again shortly." });
        return false;
    }

    async function loadGame(req, res) {
        const id = req.params.id;
        const session = typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) ? await GameSession.findById(id) : null;
        if (!session || session.game !== "lives") {
            res.status(404).json({ success: false, message: "Game not found." });
            return null;
        }
        return session;
    }

    async function questionPayload(session) {
        const question = await Question.findById(session.questions[session.step - 1]).lean();
        if (!question) return null;
        const elapsed = (Date.now() - new Date(session.questionStartedAt).getTime()) / 1000;
        return {
            number: session.step,
            level: question.difficulty || "",
            question: question.question,
            image: question.image || "",
            options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
            allowedSeconds: secondsFor(session),
            secondsLeft: Math.max(0, Math.ceil(secondsFor(session) - elapsed))
        };
    }

    function stateFor(session) {
        return {
            sessionId: String(session._id),
            playerName: session.playerName,
            subject: session.subject,
            status: session.status,
            score: session.score,
            lives: session.lives,
            answered: session.answers.length,
            total: session.questions.length
        };
    }

    async function missedFor(session) {
        const missed = session.answers.filter(answer => !answer.correct);
        const questions = await Question.find({ _id: { $in: missed.map(answer => answer.question) } }).lean();
        const byId = new Map(questions.map(question => [String(question._id), question]));
        return missed.map(answer => {
            const question = byId.get(String(answer.question)) || {};
            return {
                number: answer.step,
                question: question.question || "",
                image: question.image || "",
                options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
                chosen: answer.chosen,
                answer: question.answer || "",
                explanation: question.explanation || ""
            };
        });
    }

    async function advanceIfWaiting(session) {
        if (session.status !== "playing" || !session.waitingForNext) return session;
        const saved = await GameSession.findOneAndUpdate(
            { _id: session._id, status: "playing", step: session.step, waitingForNext: true },
            { $set: { step: session.step + 1, waitingForNext: false, questionStartedAt: new Date() } },
            { new: true }
        );
        return saved || await GameSession.findById(session._id);
    }

    app.get("/game/lives/subjects", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const groups = await Question.aggregate([
                { $group: { _id: "$subject", count: { $sum: 1 } } },
                { $match: { count: { $gte: rules.MIN_QUESTIONS }, _id: { $nin: [null, ""] } } },
                { $sort: { _id: 1 } }
            ]);
            const config = await gameSettings.game(GAME);
            res.json({
                success: true,
                enabled: config.enabled,
                seconds: config.seconds,
                subjects: groups.filter(group => subjectAllowed(config, group._id)).map(group => ({ subject: group._id, count: group.count }))
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load subjects." });
        }
    });

    app.post("/game/lives/start", async (req, res) => {
        try {
            if (!await ready(res)) return;
            if (!allowStart(req.ip)) return res.status(429).json({ success: false, message: "Too many games started. Please wait a few minutes." });
            const subject = typeof req.body.subject === "string" ? req.body.subject.trim() : "";
            if (!subject) return res.status(400).json({ success: false, message: "Choose a subject." });
            const config = await gameSettings.game(GAME);
            const problem = startProblem(config, subject);
            if (problem) return res.status(problem.status).json({ success: false, message: problem.message });
            const identity = await studentIdentity.resolve(req, req.body.playerName);
            if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });

            const pool = await Question.find({ subject }, { _id: 1, difficulty: 1 }).lean();
            const ordered = rules.orderQuestions(pool);
            if (!ordered) {
                return res.status(400).json({ success: false, message: `${subject} needs at least ${rules.MIN_QUESTIONS} questions in the bank for this game.` });
            }
            const session = await GameSession.create({
                game: "lives",
                playerName: identity.studentName,
                playerKey: identity.studentKey,
                signedIn: identity.signedIn,
                subject,
                questions: ordered,
                lives: rules.START_LIVES,
                questionStartedAt: new Date(),
                allowedSeconds: config.seconds
            });
            res.json({ success: true, state: stateFor(session), question: await questionPayload(session) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to start the game." });
        }
    });

    app.post("/game/lives/:id/answer", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadGame(req, res);
            if (!session) return;
            const number = Number(req.body.number);
            if (session.status !== "playing" || session.waitingForNext || number !== session.step) {
                return res.status(409).json({ success: false, message: "This question has already been answered." });
            }
            const question = await Question.findById(session.questions[number - 1]).lean();
            if (!question) return res.status(500).json({ success: false, message: "This question is no longer in the bank." });

            const inTime = rules.answeredInTime(new Date(session.questionStartedAt).getTime(), Date.now(), secondsFor(session));
            const typed = typeof req.body.option === "string" ? req.body.option.trim().toUpperCase() : "";
            const chosen = inTime && rules.OPTIONS.includes(typed) ? typed : "";
            const answer = String(question.answer || "").trim().toUpperCase();
            const correct = chosen !== "" && chosen === answer;
            const totals = rules.applyAnswer(session, correct);
            const outOfQuestions = number >= session.questions.length;
            const over = totals.lives <= 0 || outOfQuestions;

            const set = { score: totals.score, lives: totals.lives, waitingForNext: !over };
            if (over) {
                set.status = "finished";
                set.finishedAt = new Date();
            }
            const saved = await GameSession.findOneAndUpdate(
                { _id: session._id, status: "playing", step: number, waitingForNext: { $ne: true } },
                { $set: set, $push: { answers: { question: question._id, step: number, chosen, correct } } },
                { new: true }
            );
            if (!saved) return res.status(409).json({ success: false, message: "This question has already been answered." });

            res.json({
                success: true,
                correct,
                chosen,
                timedOut: !inTime || typed === "",
                answer,
                explanation: question.explanation || "",
                bonusLife: totals.bonusLife,
                allDone: outOfQuestions && totals.lives > 0,
                state: stateFor(saved),
                missed: over ? await missedFor(saved) : null
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to check that answer." });
        }
    });

    // The next question's timer starts only when it is shown, so reading an explanation costs no time.
    app.post("/game/lives/:id/next", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadGame(req, res);
            if (!session) return;
            if (session.status !== "playing") {
                return res.json({ success: true, state: stateFor(session), missed: await missedFor(session) });
            }
            const current = await advanceIfWaiting(session);
            res.json({ success: true, state: stateFor(current), question: await questionPayload(current) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the next question." });
        }
    });

    app.get("/game/lives-leaderboard", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const since = new Date(Date.now() - LEADERBOARD_DAYS * 24 * 60 * 60 * 1000);
            const rows = await GameSession.aggregate([
                { $match: { game: "lives", status: "finished", finishedAt: { $gte: since } } },
                { $sort: { score: -1, finishedAt: 1 } },
                { $group: { _id: "$playerKey", playerName: { $first: "$playerName" }, score: { $first: "$score" }, subject: { $first: "$subject" } } },
                { $sort: { score: -1, playerName: 1 } },
                { $limit: 10 }
            ]);
            res.json({ success: true, leaders: rows.map(row => ({ playerName: row.playerName, score: row.score, subject: row.subject })) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the leaderboard." });
        }
    });
}

module.exports = { registerThreeLivesRoutes };
