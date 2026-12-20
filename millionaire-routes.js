// Server routes for the Millionaire game. Questions come from the CBT question bank.
// The correct option stays on the server until the student has answered.

const rules = require("./millionaire");
const { createGameSettingsStore, startProblem, subjectAllowed } = require("./game-settings");

const START_WINDOW_MS = 10 * 60 * 1000;
const START_LIMIT = 40; // new games per IP every 10 minutes (a school may share one IP)
const LEADERBOARD_DAYS = 7;

const GAME = "millionaire";

function registerMillionaireRoutes(app, { gameSettings = createGameSettingsStore(), Question, GameSession, studentIdentity, databaseReady }) {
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

    async function currentLadder() {
        return (await gameSettings.get()).millionaire.ladder;
    }

    // The time per question this game started with (admin setting, usually 30 seconds).
    function baseSeconds(session) {
        return session.allowedSeconds || rules.QUESTION_SECONDS;
    }

    function validId(id) {
        return typeof id === "string" && /^[a-f0-9]{24}$/i.test(id);
    }

    function secondsLeft(session, now = Date.now()) {
        const elapsed = (now - new Date(session.questionStartedAt).getTime()) / 1000;
        return Math.max(0, Math.ceil(session.allowedSeconds - elapsed));
    }

    async function questionPayload(session, ladder) {
        const question = await Question.findById(session.questions[session.step - 1]).lean();
        if (!question) return null;
        return {
            step: session.step,
            level: rules.levelForStep(session.step),
            prize: rules.prizeFor(session.step, ladder),
            question: question.question,
            image: question.image || "",
            options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
            hidden: session.hiddenOptions || [],
            // After the "+30s" lifeline there can be more time left than the usual time per question.
            allowedSeconds: Math.max(session.allowedSeconds, secondsLeft(session)),
            secondsLeft: secondsLeft(session)
        };
    }

    function stateFor(session, ladder) {
        return {
            sessionId: String(session._id),
            playerName: session.playerName,
            subject: session.subject,
            status: session.status,
            step: session.step,
            winnings: session.winnings,
            banked: rules.prizeFor(session.step - 1, ladder),
            lifelinesUsed: session.lifelinesUsed
        };
    }

    async function reviewFor(session) {
        const ids = session.answers.map(answer => answer.question);
        const questions = await Question.find({ _id: { $in: ids } }).lean();
        const byId = new Map(questions.map(question => [String(question._id), question]));
        return session.answers.map(answer => {
            const question = byId.get(String(answer.question)) || {};
            return {
                step: answer.step,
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

    async function loadPlaying(req, res) {
        if (!validId(req.params.id)) {
            res.status(404).json({ success: false, message: "Game not found." });
            return null;
        }
        const session = await GameSession.findById(req.params.id);
        if (!session || (session.game && session.game !== "millionaire")) {
            res.status(404).json({ success: false, message: "Game not found." });
            return null;
        }
        return session;
    }

    // Subjects with enough questions for a full game.
    app.get("/game/millionaire/subjects", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const groups = await Question.aggregate([
                { $group: { _id: "$subject", count: { $sum: 1 } } },
                { $match: { count: { $gte: rules.TOTAL_STEPS }, _id: { $nin: [null, ""] } } },
                { $sort: { _id: 1 } }
            ]);
            const settings = await gameSettings.get();
            const config = settings.games.millionaire;
            res.json({
                success: true,
                enabled: config.enabled,
                seconds: config.seconds,
                subjects: groups.filter(group => subjectAllowed(config, group._id)).map(group => ({ subject: group._id, count: group.count })),
                ladder: settings.millionaire.ladder,
                prizeUnit: settings.millionaire.prizeUnit,
                safeSteps: rules.SAFE_STEPS
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load subjects." });
        }
    });

    app.post("/game/millionaire/start", async (req, res) => {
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
            const picked = rules.pickQuestions(pool);
            if (!picked) {
                return res.status(400).json({
                    success: false,
                    message: `${subject} needs at least ${rules.TOTAL_STEPS} questions in the bank for a game.`
                });
            }

            const session = await GameSession.create({
                playerName: identity.studentName,
                playerKey: identity.studentKey,
                signedIn: identity.signedIn,
                subject,
                questions: picked,
                allowedSeconds: config.seconds,
                questionStartedAt: new Date()
            });
            const ladder = await currentLadder();
            res.json({ success: true, state: stateFor(session, ladder), question: await questionPayload(session, ladder) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to start the game." });
        }
    });

    // Lets a refreshed page carry on with the same game.
    app.get("/game/millionaire/:id", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlaying(req, res);
            if (!session) return;
            const ladder = await currentLadder();
            if (session.status !== "playing") {
                return res.json({ success: true, state: stateFor(session, ladder), review: await reviewFor(session) });
            }
            res.json({ success: true, state: stateFor(session, ladder), question: await questionPayload(session, ladder) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the game." });
        }
    });

    app.post("/game/millionaire/:id/answer", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlaying(req, res);
            if (!session) return;
            if (session.status !== "playing") {
                return res.status(409).json({ success: false, message: "This game has already ended." });
            }
            const step = Number(req.body.step);
            if (step !== session.step) {
                return res.status(409).json({ success: false, message: "This question has already been answered." });
            }

            const question = await Question.findById(session.questions[step - 1]).lean();
            if (!question) return res.status(500).json({ success: false, message: "This question is no longer in the bank." });

            const typed = typeof req.body.option === "string" ? req.body.option.trim().toUpperCase() : "";
            const inTime = rules.answeredInTime(new Date(session.questionStartedAt).getTime(), session.allowedSeconds, Date.now());
            const chosen = inTime && rules.OPTIONS.includes(typed) ? typed : "";
            const answer = String(question.answer || "").trim().toUpperCase();
            const correct = chosen !== "" && chosen === answer;

            const ladder = await currentLadder();
            const update = {
                $push: { answers: { question: question._id, step, chosen, correct } },
                $set: { hiddenOptions: [] }
            };
            let status = "playing";
            let winnings = session.winnings;
            if (!correct) {
                status = "lost";
                winnings = rules.prizeAfterWrong(step, ladder);
            } else if (step === rules.TOTAL_STEPS) {
                status = "won";
                winnings = rules.prizeFor(step, ladder);
            } else {
                winnings = rules.prizeFor(step, ladder);
                update.$set.step = step + 1;
                // Each new question gets the time this game started with.
                update.$set.allowedSeconds = baseSeconds(session);
                update.$set.questionStartedAt = new Date();
            }
            update.$set.status = status;
            update.$set.winnings = winnings;
            if (status !== "playing") update.$set.finishedAt = new Date();

            // Only one answer per question counts, even if the button is pressed twice.
            const saved = await GameSession.findOneAndUpdate(
                { _id: session._id, status: "playing", step },
                update,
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
                state: stateFor(saved, ladder),
                next: status === "playing" ? await questionPayload(saved, ladder) : null,
                review: status === "playing" ? null : await reviewFor(saved)
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to check that answer." });
        }
    });

    app.post("/game/millionaire/:id/lifeline", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlaying(req, res);
            if (!session) return;
            const type = req.body.type;
            if (session.status !== "playing") return res.status(409).json({ success: false, message: "This game has already ended." });
            if (!rules.LIFELINES.includes(type)) return res.status(400).json({ success: false, message: "Unknown lifeline." });
            if (session.lifelinesUsed.includes(type)) return res.status(409).json({ success: false, message: "You have already used that lifeline." });
            if (secondsLeft(session) <= 0) return res.status(409).json({ success: false, message: "Time is up for this question." });

            const set = {};
            if (type === "fifty") {
                const question = await Question.findById(session.questions[session.step - 1], { answer: 1 }).lean();
                set.hiddenOptions = rules.fiftyFifty(String(question && question.answer || "").trim().toUpperCase());
            } else if (type === "time") {
                // 30 more seconds for this question only: its timer is treated as starting 30 seconds later.
                set.questionStartedAt = new Date(new Date(session.questionStartedAt).getTime() + rules.EXTRA_SECONDS * 1000);
            } else {
                const pool = await Question.find({ subject: session.subject }, { _id: 1, difficulty: 1 }).lean();
                const used = [...session.questions, ...session.answers.map(answer => answer.question)];
                const replacement = rules.pickSwap(pool, used, session.step);
                if (!replacement) return res.status(409).json({ success: false, message: "There is no other question to swap in for this subject." });
                const questions = session.questions.map(String);
                questions[session.step - 1] = replacement;
                set.questions = questions;
                set.hiddenOptions = [];
                set.allowedSeconds = baseSeconds(session);
                set.questionStartedAt = new Date();
            }

            const saved = await GameSession.findOneAndUpdate(
                { _id: session._id, status: "playing", step: session.step, lifelinesUsed: { $ne: type } },
                { $set: set, $push: { lifelinesUsed: type } },
                { new: true }
            );
            if (!saved) return res.status(409).json({ success: false, message: "That lifeline could not be used now." });
            const ladder = await currentLadder();
            res.json({ success: true, state: stateFor(saved, ladder), question: await questionPayload(saved, ladder) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to use that lifeline." });
        }
    });

    // Stop and keep the money already won.
    app.post("/game/millionaire/:id/walk", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlaying(req, res);
            if (!session) return;
            if (session.status !== "playing") return res.status(409).json({ success: false, message: "This game has already ended." });
            const ladder = await currentLadder();
            const saved = await GameSession.findOneAndUpdate(
                { _id: session._id, status: "playing", step: session.step },
                { $set: { status: "walked", winnings: rules.prizeFor(session.step - 1, ladder), finishedAt: new Date(), hiddenOptions: [] } },
                { new: true }
            );
            if (!saved) return res.status(409).json({ success: false, message: "This game has already ended." });

            // Show the question they walked away from, with its answer, so they still learn from it.
            const question = await Question.findById(session.questions[session.step - 1]).lean();
            const review = await reviewFor(saved);
            if (question) {
                review.push({
                    step: session.step,
                    question: question.question,
                    image: question.image || "",
                    options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
                    chosen: "",
                    answer: question.answer,
                    correct: null,
                    explanation: question.explanation || ""
                });
            }
            res.json({ success: true, state: stateFor(saved, ladder), review });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to end the game." });
        }
    });

    // Best game per player over the last 7 days.
    app.get("/game/millionaire-leaderboard", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const since = new Date(Date.now() - LEADERBOARD_DAYS * 24 * 60 * 60 * 1000);
            const match = { game: "millionaire", status: { $in: ["won", "lost", "walked"] }, finishedAt: { $gte: since } };
            const subject = typeof req.query.subject === "string" ? req.query.subject.trim() : "";
            if (subject) match.subject = subject;
            const rows = await GameSession.aggregate([
                { $match: match },
                { $sort: { winnings: -1, finishedAt: 1 } },
                { $group: {
                    _id: "$playerKey",
                    playerName: { $first: "$playerName" },
                    winnings: { $first: "$winnings" },
                    subject: { $first: "$subject" },
                    games: { $sum: 1 }
                } },
                { $sort: { winnings: -1, playerName: 1 } },
                { $limit: 10 }
            ]);
            res.json({
                success: true,
                leaders: rows.map(row => ({ playerName: row.playerName, winnings: row.winnings, subject: row.subject, games: row.games }))
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the leaderboard." });
        }
    });
}

module.exports = { registerMillionaireRoutes };
