// Server routes for the Daily Challenge: five questions per subject per day, the same for everyone.

const rules = require("./daily-challenge");
const { createGameSettingsStore, startProblem, subjectAllowed } = require("./game-settings");

const RECENT_DAYS = 7; // try not to repeat questions used in the last week

const GAME = "daily";

// The time per question this game started with (older games saved before the setting: the usual time).
function secondsFor(session) {
    return session.allowedSeconds || rules.QUESTION_SECONDS;
}


function registerDailyChallengeRoutes(app, { gameSettings = createGameSettingsStore(), Question, GameSession, DailySet, studentIdentity, databaseReady }) {
    async function ready(res) {
        if (await databaseReady) return true;
        res.status(503).json({ success: false, message: "The game is unavailable right now. Please try again shortly." });
        return false;
    }

    async function loadPlay(req, res) {
        const id = req.params.id;
        const session = typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) ? await GameSession.findById(id) : null;
        if (!session || session.game !== "daily") {
            res.status(404).json({ success: false, message: "Game not found." });
            return null;
        }
        return session;
    }

    // Today's set for a subject, created by the first student to play it.
    async function todaysSet(subject, date) {
        const existing = await DailySet.findOne({ date, subject }).lean();
        if (existing) return existing;
        const pool = await Question.find({ subject }, { _id: 1, difficulty: 1 }).lean();
        const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60 * 1000);
        const recentSets = await DailySet.find({ subject, createdAt: { $gte: since } }, { questions: 1 }).lean();
        const picked = rules.pickDailyQuestions(pool, recentSets.flatMap(set => set.questions));
        if (!picked) return null;
        try {
            return (await DailySet.create({ date, subject, questions: picked })).toObject?.() || { date, subject, questions: picked };
        } catch (error) {
            // Another student created it at the same moment: use theirs.
            if (error && error.code === 11000) return DailySet.findOne({ date, subject }).lean();
            throw error;
        }
    }

    async function questionPayload(session) {
        const question = await Question.findById(session.questions[session.step - 1]).lean();
        if (!question) return null;
        const elapsed = (Date.now() - new Date(session.questionStartedAt).getTime()) / 1000;
        return {
            number: session.step,
            total: session.questions.length,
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
            date: session.dailyDate,
            status: session.status,
            score: session.score,
            answered: session.answers.length,
            total: session.questions.length,
            seconds: Math.round(session.totalMs / 100) / 10
        };
    }

    async function streakFor(playerKey) {
        const dates = await GameSession.distinct("dailyDate", { game: "daily", playerKey, status: "finished" });
        return rules.streakFrom(dates, rules.todayInNigeria());
    }

    async function leadersFor(subject, date) {
        const plays = await GameSession.find(
            { game: "daily", dailyDate: date, subject, status: "finished" },
            { playerName: 1, score: 1, totalMs: 1 }
        ).lean();
        return rules.rankPlays(plays).map(play => ({
            playerName: play.playerName,
            score: play.score,
            seconds: Math.round(play.totalMs / 100) / 10
        }));
    }

    async function resultsFor(session) {
        const questions = await Question.find({ _id: { $in: session.questions } }).lean();
        const byId = new Map(questions.map(question => [String(question._id), question]));
        const review = session.answers.map(answer => {
            const question = byId.get(String(answer.question)) || {};
            return {
                number: answer.step,
                question: question.question || "",
                image: question.image || "",
                options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
                chosen: answer.chosen,
                answer: question.answer || "",
                correct: answer.correct,
                explanation: question.explanation || ""
            };
        });
        const leaders = await leadersFor(session.subject, session.dailyDate);
        const rank = leaders.findIndex(play => play.playerName === session.playerName) + 1;
        return { review, leaders: leaders.slice(0, 10), rank, players: leaders.length, streak: await streakFor(session.playerKey) };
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

    app.get("/game/daily/subjects", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const groups = await Question.aggregate([
                { $group: { _id: "$subject", count: { $sum: 1 } } },
                { $match: { count: { $gte: rules.QUESTION_COUNT }, _id: { $nin: [null, ""] } } },
                { $sort: { _id: 1 } }
            ]);
            const config = await gameSettings.game(GAME);
            res.json({
                success: true,
                date: rules.todayInNigeria(),
                enabled: config.enabled,
                seconds: config.seconds,
                subjects: groups.map(group => group._id).filter(subject => subjectAllowed(config, subject))
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load subjects." });
        }
    });

    // A student's streak and which subjects they have already played today.
    app.get("/game/daily/status", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const identity = await studentIdentity.resolve(req, req.query.playerName);
            if (!identity.ok) return res.json({ success: true, streak: 0, played: {} });
            const today = rules.todayInNigeria();
            const plays = await GameSession.find(
                { game: "daily", dailyDate: today, playerKey: identity.studentKey, status: "finished" },
                { subject: 1, score: 1 }
            ).lean();
            const played = {};
            for (const play of plays) played[play.subject] = play.score;
            res.json({ success: true, date: today, streak: await streakFor(identity.studentKey), played });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load your streak." });
        }
    });

    app.post("/game/daily/start", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const subject = typeof req.body.subject === "string" ? req.body.subject.trim() : "";
            if (!subject) return res.status(400).json({ success: false, message: "Choose a subject." });
            const identity = await studentIdentity.resolve(req, req.body.playerName);
            if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });

            const date = rules.todayInNigeria();
            const existing = await GameSession.findOne({ game: "daily", dailyDate: date, subject, playerKey: identity.studentKey });
            if (existing) {
                if (existing.status === "finished") {
                    return res.json({ success: true, alreadyPlayed: true, state: stateFor(existing), results: await resultsFor(existing) });
                }
                const current = await advanceIfWaiting(existing);
                return res.json({ success: true, state: stateFor(current), question: await questionPayload(current) });
            }

            const config = await gameSettings.game(GAME);
            const problem = startProblem(config, subject);
            if (problem) return res.status(problem.status).json({ success: false, message: problem.message });
            const set = await todaysSet(subject, date);
            if (!set) return res.status(400).json({ success: false, message: `${subject} needs at least ${rules.QUESTION_COUNT} questions in the bank.` });
            const session = await GameSession.create({
                game: "daily",
                dailyDate: date,
                playerName: identity.studentName,
                playerKey: identity.studentKey,
                signedIn: identity.signedIn,
                subject,
                questions: set.questions,
                questionStartedAt: new Date(),
                allowedSeconds: config.seconds
            });
            res.json({ success: true, state: stateFor(session), question: await questionPayload(session) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to start today's challenge." });
        }
    });

    app.post("/game/daily/:id/answer", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlay(req, res);
            if (!session) return;
            const number = Number(req.body.number);
            if (session.status !== "playing" || session.waitingForNext || number !== session.step) {
                return res.status(409).json({ success: false, message: "This question has already been answered." });
            }
            const question = await Question.findById(session.questions[number - 1]).lean();
            if (!question) return res.status(500).json({ success: false, message: "This question is no longer in the bank." });

            const startedAt = new Date(session.questionStartedAt).getTime();
            const now = Date.now();
            const inTime = rules.answeredInTime(startedAt, now, secondsFor(session));
            const typed = typeof req.body.option === "string" ? req.body.option.trim().toUpperCase() : "";
            const chosen = inTime && rules.OPTIONS.includes(typed) ? typed : "";
            const answer = String(question.answer || "").trim().toUpperCase();
            const correct = chosen !== "" && chosen === answer;
            const last = number >= session.questions.length;

            const set = {
                score: session.score + (correct ? 1 : 0),
                totalMs: session.totalMs + rules.answerTimeMs(startedAt, now, secondsFor(session)),
                waitingForNext: !last
            };
            if (last) {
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
                state: stateFor(saved),
                results: last ? await resultsFor(saved) : null
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to check that answer." });
        }
    });

    app.post("/game/daily/:id/next", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlay(req, res);
            if (!session) return;
            if (session.status !== "playing") {
                return res.json({ success: true, state: stateFor(session), results: await resultsFor(session) });
            }
            const current = await advanceIfWaiting(session);
            res.json({ success: true, state: stateFor(current), question: await questionPayload(current) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the next question." });
        }
    });

    // Today's top players for one subject.
    app.get("/game/daily-leaderboard", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const subject = typeof req.query.subject === "string" ? req.query.subject.trim() : "";
            if (!subject) return res.json({ success: true, leaders: [] });
            const leaders = await leadersFor(subject, rules.todayInNigeria());
            res.json({ success: true, leaders: leaders.slice(0, 10), players: leaders.length });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the leaderboard." });
        }
    });
}

module.exports = { registerDailyChallengeRoutes };
