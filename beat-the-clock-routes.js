// Server routes for the Beat the Clock game. The server keeps the clock, the score and the answers,
// so the score on the leaderboard cannot be changed from the browser.

const rules = require("./beat-the-clock");
const { createGameSettingsStore, startProblem, subjectAllowed } = require("./game-settings");

const START_WINDOW_MS = 10 * 60 * 1000;
const START_LIMIT = 60; // new rounds per IP every 10 minutes (a school may share one IP)
const LEADERBOARD_DAYS = 7;

const GAME = "clock";

// The round length this game started with (admin setting, usually 60 seconds).
function roundSeconds(session) {
    return session.allowedSeconds || rules.ROUND_SECONDS;
}

function registerBeatTheClockRoutes(app, { gameSettings = createGameSettingsStore(), Question, GameSession, studentIdentity, databaseReady }) {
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

    async function loadRound(req, res) {
        const id = req.params.id;
        const session = typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) ? await GameSession.findById(id) : null;
        if (!session || session.game !== "clock") {
            res.status(404).json({ success: false, message: "Game not found." });
            return null;
        }
        return session;
    }

    async function questionPayload(session) {
        const id = session.questions[session.step - 1];
        if (!id) return null;
        const question = await Question.findById(id).lean();
        if (!question) return null;
        return {
            number: session.step,
            question: question.question,
            image: question.image || "",
            options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD }
        };
    }

    function stateFor(session, now = Date.now()) {
        return {
            sessionId: String(session._id),
            playerName: session.playerName,
            subject: session.subject,
            status: session.status,
            score: session.score,
            streak: session.streak,
            bestStreak: session.bestStreak,
            multiplier: rules.multiplierFor(session.streak),
            answered: session.answers.length,
            correct: session.answers.filter(answer => answer.correct).length,
            roundSeconds: roundSeconds(session),
            timeLeftMs: session.status === "playing"
                ? rules.timeLeftMs(new Date(session.questionStartedAt).getTime(), now, roundSeconds(session))
                : 0
        };
    }

    async function reviewFor(session) {
        const ids = session.answers.map(answer => answer.question);
        const questions = await Question.find({ _id: { $in: ids } }).lean();
        const byId = new Map(questions.map(question => [String(question._id), question]));
        return session.answers.map((answer, index) => {
            const question = byId.get(String(answer.question)) || {};
            return {
                number: index + 1,
                question: question.question || "",
                image: question.image || "",
                options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
                chosen: answer.chosen,
                answer: question.answer || "",
                correct: answer.correct,
                explanation: question.explanation || ""
            };
        });
    }

    async function finish(session) {
        const saved = await GameSession.findOneAndUpdate(
            { _id: session._id, status: "playing" },
            { $set: { status: "finished", finishedAt: new Date() } },
            { new: true }
        );
        return saved || await GameSession.findById(session._id);
    }

    app.get("/game/clock/subjects", async (req, res) => {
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

    app.post("/game/clock/start", async (req, res) => {
        try {
            if (!await ready(res)) return;
            if (!allowStart(req.ip)) {
                return res.status(429).json({ success: false, message: "Too many games started. Please wait a few minutes." });
            }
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
                return res.status(400).json({
                    success: false,
                    message: `${subject} needs at least ${rules.MIN_QUESTIONS} questions in the bank for this game.`
                });
            }

            // The clock starts now, on the server.
            const session = await GameSession.create({
                game: "clock",
                playerName: identity.studentName,
                playerKey: identity.studentKey,
                signedIn: identity.signedIn,
                subject,
                questions: ordered,
                questionStartedAt: new Date(),
                allowedSeconds: config.seconds
            });
            res.json({ success: true, state: stateFor(session), question: await questionPayload(session) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to start the game." });
        }
    });

    app.post("/game/clock/:id/answer", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadRound(req, res);
            if (!session) return;
            if (session.status !== "playing") {
                return res.status(409).json({ success: false, message: "This round has already ended." });
            }
            const number = Number(req.body.number);
            if (number !== session.step) {
                return res.status(409).json({ success: false, message: "This question has already been answered." });
            }

            // An answer after the whole minute (plus a small allowance) ends the round without counting.
            if (!rules.answeredInTime(new Date(session.questionStartedAt).getTime(), Date.now(), roundSeconds(session))) {
                const ended = await finish(session);
                return res.json({ success: true, timeUp: true, state: stateFor(ended), next: null, review: await reviewFor(ended) });
            }

            const question = await Question.findById(session.questions[number - 1]).lean();
            if (!question) return res.status(500).json({ success: false, message: "This question is no longer in the bank." });

            const typed = typeof req.body.option === "string" ? req.body.option.trim().toUpperCase() : "";
            const chosen = rules.OPTIONS.includes(typed) ? typed : ""; // "" means skipped
            const answer = String(question.answer || "").trim().toUpperCase();
            const correct = chosen !== "" && chosen === answer;
            const totals = rules.applyAnswer(session, correct);
            const outOfQuestions = number >= session.questions.length;

            const set = { score: totals.score, streak: totals.streak, bestStreak: totals.bestStreak, step: number + 1 };
            if (outOfQuestions) {
                set.status = "finished";
                set.finishedAt = new Date();
            }
            const saved = await GameSession.findOneAndUpdate(
                { _id: session._id, status: "playing", step: number },
                { $set: set, $push: { answers: { question: question._id, step: number, chosen, correct } } },
                { new: true }
            );
            if (!saved) return res.status(409).json({ success: false, message: "This question has already been answered." });

            res.json({
                success: true,
                correct,
                chosen,
                answer,
                points: totals.points,
                state: stateFor(saved),
                next: outOfQuestions ? null : await questionPayload(saved),
                review: outOfQuestions ? await reviewFor(saved) : null
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to check that answer." });
        }
    });

    // Called by the page when the minute runs out: ends the round and returns the review.
    app.post("/game/clock/:id/finish", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadRound(req, res);
            if (!session) return;
            if (session.status === "playing" &&
                rules.timeLeftMs(new Date(session.questionStartedAt).getTime(), Date.now(), roundSeconds(session)) > 3000) {
                return res.status(409).json({ success: false, message: "There is still time left in this round." });
            }
            const ended = session.status === "playing" ? await finish(session) : session;
            res.json({ success: true, state: stateFor(ended), review: await reviewFor(ended) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to end the round." });
        }
    });

    // Best score per player over the last 7 days.
    app.get("/game/clock-leaderboard", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const since = new Date(Date.now() - LEADERBOARD_DAYS * 24 * 60 * 60 * 1000);
            const match = { game: "clock", status: "finished", finishedAt: { $gte: since } };
            const subject = typeof req.query.subject === "string" ? req.query.subject.trim() : "";
            if (subject) match.subject = subject;
            const rows = await GameSession.aggregate([
                { $match: match },
                { $sort: { score: -1, finishedAt: 1 } },
                { $group: {
                    _id: "$playerKey",
                    playerName: { $first: "$playerName" },
                    score: { $first: "$score" },
                    bestStreak: { $first: "$bestStreak" },
                    subject: { $first: "$subject" }
                } },
                { $sort: { score: -1, playerName: 1 } },
                { $limit: 10 }
            ]);
            res.json({
                success: true,
                leaders: rows.map(row => ({ playerName: row.playerName, score: row.score, bestStreak: row.bestStreak, subject: row.subject }))
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the leaderboard." });
        }
    });
}

module.exports = { registerBeatTheClockRoutes };
