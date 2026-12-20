// Server routes for the Challenge a Friend game. Everyone with the same code plays the same ten
// questions in the same order. The server keeps the answers, the timer and the scores.

const rules = require("./friend-challenge");
const { createGameSettingsStore, startProblem, subjectAllowed } = require("./game-settings");

const START_WINDOW_MS = 10 * 60 * 1000;
const START_LIMIT = 60; // new games per IP every 10 minutes (a school may share one IP)

const GAME = "challenge";

// The time per question this game started with (older games saved before the setting: the usual time).
function secondsFor(session) {
    return session.allowedSeconds || rules.QUESTION_SECONDS;
}


function registerFriendChallengeRoutes(app, { gameSettings = createGameSettingsStore(), Question, GameSession, Challenge, studentIdentity, databaseReady }) {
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

    async function loadPlay(req, res) {
        const id = req.params.id;
        const session = typeof id === "string" && /^[a-f0-9]{24}$/i.test(id) ? await GameSession.findById(id) : null;
        if (!session || session.game !== "challenge") {
            res.status(404).json({ success: false, message: "Game not found." });
            return null;
        }
        return session;
    }

    async function creatorSeconds(code) {
        const creator = await GameSession.findOne({ game: "challenge", challengeCode: code, isCreator: true }, { allowedSeconds: 1 }).lean();
        return (creator && creator.allowedSeconds) || rules.QUESTION_SECONDS;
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
            code: session.challengeCode,
            isCreator: session.isCreator,
            status: session.status,
            score: session.score,
            answered: session.answers.length,
            total: session.questions.length,
            totalMs: session.totalMs
        };
    }

    async function playersFor(code) {
        const plays = await GameSession.find(
            { game: "challenge", challengeCode: code, status: "finished" },
            { playerName: 1, score: 1, totalMs: 1, isCreator: 1, finishedAt: 1, answers: 1 }
        ).lean();
        return rules.rankPlays(plays).map(play => ({
            playerName: play.playerName,
            score: play.score,
            seconds: Math.round(play.totalMs / 100) / 10,
            isCreator: Boolean(play.isCreator),
            id: String(play._id)
        }));
    }

    // Moves on to the next question if the last one was answered; the new question's timer starts now.
    async function advanceIfWaiting(session) {
        if (session.status !== "playing" || !session.waitingForNext) return session;
        const saved = await GameSession.findOneAndUpdate(
            { _id: session._id, status: "playing", step: session.step, waitingForNext: true },
            { $set: { step: session.step + 1, waitingForNext: false, questionStartedAt: new Date() } },
            { new: true }
        );
        return saved || await GameSession.findById(session._id);
    }

    async function creatorPlay(code) {
        return GameSession.findOne({ game: "challenge", challengeCode: code, isCreator: true, status: "finished" }).lean();
    }

    // The question-by-question review; for a friend it also shows what the creator chose.
    async function reviewFor(session) {
        const questions = await Question.find({ _id: { $in: session.questions } }).lean();
        const byId = new Map(questions.map(question => [String(question._id), question]));
        const creator = session.isCreator ? null : await creatorPlay(session.challengeCode);
        const creatorByStep = new Map((creator ? creator.answers : []).map(answer => [answer.step, answer]));
        return session.answers.map(answer => {
            const question = byId.get(String(answer.question)) || {};
            const theirs = creatorByStep.get(answer.step);
            return {
                number: answer.step,
                question: question.question || "",
                image: question.image || "",
                options: { A: question.optionA, B: question.optionB, C: question.optionC, D: question.optionD },
                chosen: answer.chosen,
                answer: question.answer || "",
                correct: answer.correct,
                explanation: question.explanation || "",
                creatorChosen: theirs ? theirs.chosen : null,
                creatorCorrect: theirs ? theirs.correct : null
            };
        });
    }

    async function resultsFor(session) {
        const challenge = await Challenge.findOne({ code: session.challengeCode }).lean();
        const creator = session.isCreator ? null : await creatorPlay(session.challengeCode);
        return {
            code: session.challengeCode,
            subject: session.subject,
            creatorName: challenge ? challenge.creatorName : "",
            creatorScore: creator ? creator.score : null,
            creatorSeconds: creator ? Math.round(creator.totalMs / 100) / 10 : null,
            expiresAt: challenge ? challenge.expiresAt : null,
            players: await playersFor(session.challengeCode),
            review: await reviewFor(session)
        };
    }

    app.get("/game/challenge/subjects", async (req, res) => {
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
                enabled: config.enabled,
                seconds: config.seconds,
                subjects: groups.filter(group => subjectAllowed(config, group._id)).map(group => ({ subject: group._id, count: group.count }))
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load subjects." });
        }
    });

    // Information about a code before joining: who set it, which subject, and whether it can be played.
    app.get("/game/challenge/code/:code", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const code = rules.normalizeCode(req.params.code);
            const challenge = code ? await Challenge.findOne({ code }).lean() : null;
            if (!challenge) return res.status(404).json({ success: false, message: "No challenge has that code. Check the letters and try again." });
            const creator = await creatorPlay(code);
            res.json({
                success: true,
                code,
                subject: challenge.subject,
                creatorName: challenge.creatorName,
                creatorScore: creator ? creator.score : null,
                ready: Boolean(challenge.ready),
                expired: new Date(challenge.expiresAt).getTime() < Date.now(),
                expiresAt: challenge.expiresAt,
                players: await playersFor(code)
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to look up that code." });
        }
    });

    app.post("/game/challenge/create", async (req, res) => {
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
            const picked = rules.pickChallengeQuestions(pool);
            if (!picked) {
                return res.status(400).json({ success: false, message: `${subject} needs at least ${rules.QUESTION_COUNT} questions in the bank for a challenge.` });
            }

            let challenge = null;
            for (let attempt = 0; attempt < 8 && !challenge; attempt++) {
                const code = rules.makeCode();
                if (await Challenge.exists({ code })) continue;
                challenge = await Challenge.create({
                    code,
                    subject,
                    questions: picked,
                    creatorName: identity.studentName,
                    creatorKey: identity.studentKey,
                    expiresAt: new Date(Date.now() + rules.CHALLENGE_DAYS * 24 * 60 * 60 * 1000)
                });
            }
            if (!challenge) return res.status(500).json({ success: false, message: "Unable to create a challenge code. Please try again." });

            const session = await GameSession.create({
                game: "challenge",
                challengeCode: challenge.code,
                isCreator: true,
                playerName: identity.studentName,
                playerKey: identity.studentKey,
                signedIn: identity.signedIn,
                subject,
                questions: picked,
                questionStartedAt: new Date(),
                allowedSeconds: config.seconds
            });
            res.json({ success: true, state: stateFor(session), question: await questionPayload(session) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to start the challenge." });
        }
    });

    app.post("/game/challenge/join", async (req, res) => {
        try {
            if (!await ready(res)) return;
            if (!allowStart(req.ip)) return res.status(429).json({ success: false, message: "Too many games started. Please wait a few minutes." });
            const problem = startProblem(await gameSettings.game(GAME));
            if (problem) return res.status(problem.status).json({ success: false, message: problem.message });
            const code = rules.normalizeCode(req.body.code);
            const challenge = code ? await Challenge.findOne({ code }).lean() : null;
            if (!challenge) return res.status(404).json({ success: false, message: "No challenge has that code. Check the letters and try again." });
            if (new Date(challenge.expiresAt).getTime() < Date.now()) {
                return res.status(410).json({ success: false, message: "This challenge has expired. Ask your friend for a new one." });
            }
            if (!challenge.ready) {
                return res.status(409).json({ success: false, message: `${challenge.creatorName} hasn't finished this challenge yet. Try again soon.` });
            }
            const identity = await studentIdentity.resolve(req, req.body.playerName);
            if (!identity.ok) return res.status(identity.status).json({ success: false, message: identity.message });
            if (identity.studentKey === challenge.creatorKey) {
                return res.status(409).json({ success: false, message: "This is your own challenge. Send the code to a friend instead." });
            }
            const already = await GameSession.findOne({ game: "challenge", challengeCode: code, playerKey: identity.studentKey }).lean();
            if (already) {
                if (already.status === "playing") {
                    const session = await advanceIfWaiting(await GameSession.findById(already._id));
                    return res.json({ success: true, state: stateFor(session), question: await questionPayload(session), resumed: true });
                }
                return res.status(409).json({ success: false, message: "You have already played this challenge. Each person can play it once." });
            }

            const session = await GameSession.create({
                game: "challenge",
                challengeCode: code,
                isCreator: false,
                playerName: identity.studentName,
                playerKey: identity.studentKey,
                signedIn: identity.signedIn,
                subject: challenge.subject,
                questions: challenge.questions,
                questionStartedAt: new Date(),
                // Friends get the same time per question as the person who made the challenge, so it stays fair.
                allowedSeconds: await creatorSeconds(code)
            });
            res.json({ success: true, state: stateFor(session), question: await questionPayload(session) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to join the challenge." });
        }
    });

    app.post("/game/challenge/:id/answer", async (req, res) => {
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
            if (last && saved.isCreator) await Challenge.updateOne({ code: saved.challengeCode }, { $set: { ready: true } });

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

    // The next question's timer starts only when it is shown, so reading an explanation costs no time.
    app.post("/game/challenge/:id/next", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlay(req, res);
            if (!session) return;
            if (session.status !== "playing") return res.status(409).json({ success: false, message: "This game has already ended." });
            const current = await advanceIfWaiting(session);
            res.json({ success: true, state: stateFor(current), question: await questionPayload(current) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the next question." });
        }
    });

    // Results of a finished play (for example after a page refresh).
    app.get("/game/challenge/:id/results", async (req, res) => {
        try {
            if (!await ready(res)) return;
            const session = await loadPlay(req, res);
            if (!session) return;
            if (session.status !== "finished") return res.status(409).json({ success: false, message: "This game is still being played." });
            res.json({ success: true, state: stateFor(session), results: await resultsFor(session) });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the results." });
        }
    });
}

module.exports = { registerFriendChallengeRoutes };
