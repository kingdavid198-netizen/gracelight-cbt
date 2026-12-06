const MAX_EXPLANATION_LENGTH = 2000;

function cleanExplanation(value) {
    if (typeof value === "number") value = String(value);
    if (typeof value !== "string") return "";
    return value.trim().slice(0, MAX_EXPLANATION_LENGTH);
}

// Results keep a copy of each question as it was when submitted. For results saved before a
// question had an explanation, look the explanation up from the current question bank.
async function fillMissingExplanations(results, Question) {
    if (!Array.isArray(results) || !results.length) return results || [];

    const wanted = new Map();
    for (const result of results) {
        if (!Array.isArray(result.answersReview)) continue;
        for (const item of result.answersReview) {
            if (item && !item.explanation && item.question) {
                const key = `${result.subject}\u0000${result.topic}`;
                if (!wanted.has(key)) wanted.set(key, { subject: result.subject, topic: result.topic, texts: new Set() });
                wanted.get(key).texts.add(item.question);
            }
        }
    }
    if (!wanted.size) return results;

    const found = new Map();
    for (const { subject, topic, texts } of wanted.values()) {
        const questions = await Question.find({ subject, topic, question: { $in: [...texts] } })
            .select("question explanation")
            .lean();
        for (const question of questions) {
            if (question.explanation) found.set(`${subject}\u0000${topic}\u0000${question.question}`, question.explanation);
        }
    }

    for (const result of results) {
        if (!Array.isArray(result.answersReview)) continue;
        for (const item of result.answersReview) {
            if (item && !item.explanation && item.question) {
                const explanation = found.get(`${result.subject}\u0000${result.topic}\u0000${item.question}`);
                if (explanation) item.explanation = explanation;
            }
        }
    }
    return results;
}

module.exports = { cleanExplanation, fillMissingExplanations, MAX_EXPLANATION_LENGTH };
