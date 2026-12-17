// Rules for sitting several subjects in one exam (one PIN, one timer, JAMB style).
//  - 1 to 4 subjects, each with its own topic.
//  - Each subject only once.
//  - With more than one subject, English must be one of them (it is placed first).
// The attempt's subject and topic become combined labels, e.g. "English + Biology".

const MAX_SECTIONS = 4;
const COMPULSORY_SUBJECT = "English";
const LABEL_SEPARATOR = " + ";

function clean(value) {
    return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

/**
 * Validate the sections an exam start request asked for.
 * Returns { sections, subject, topic } or { error }.
 * A single section is returned as a normal one-subject exam (sections: null).
 */
function normalizeSections(rawSections) {
    if (!Array.isArray(rawSections) || rawSections.length < 1 || rawSections.length > MAX_SECTIONS) {
        return { error: `Choose between 1 and ${MAX_SECTIONS} subjects.` };
    }
    const sections = [];
    for (const raw of rawSections) {
        if (!raw || typeof raw !== "object" || Array.isArray(raw) || Object.keys(raw).some(key => key !== "subject" && key !== "topic")) {
            return { error: "Each subject needs a subject and a topic." };
        }
        const subject = clean(raw.subject);
        const topic = clean(raw.topic);
        if (!subject || !topic || subject.length > 60 || topic.length > 120) {
            return { error: "Each subject needs a subject and a topic." };
        }
        sections.push({ subject, topic });
    }

    const seen = new Set();
    for (const section of sections) {
        const key = section.subject.toLowerCase();
        if (seen.has(key)) return { error: `${section.subject} was chosen more than once. Choose each subject only once.` };
        seen.add(key);
    }

    if (sections.length === 1) {
        return { sections: null, subject: sections[0].subject, topic: sections[0].topic };
    }

    const englishIndex = sections.findIndex(section => section.subject.toLowerCase() === COMPULSORY_SUBJECT.toLowerCase());
    if (englishIndex === -1) {
        return { error: `${COMPULSORY_SUBJECT} is compulsory when you choose more than one subject.` };
    }
    const ordered = [sections[englishIndex], ...sections.filter((_, index) => index !== englishIndex)];
    return {
        sections: ordered,
        subject: ordered.map(section => section.subject).join(LABEL_SEPARATOR),
        topic: ordered.map(section => section.topic).join(LABEL_SEPARATOR)
    };
}

/**
 * Split an attempt's question list back into its subjects, in order:
 * [{ subject, topic, questionIds, sectionIndex, sectionCount }]. A one-subject exam gives one entry.
 */
function splitAttemptSections(attempt) {
    const questionIds = Array.from(attempt.questionIds || []);
    const sections = Array.isArray(attempt.sections) && attempt.sections.length > 1
        ? attempt.sections
        : [{ subject: attempt.subject, topic: attempt.topic, questionCount: questionIds.length }];
    let start = 0;
    return sections.map((section, sectionIndex) => {
        const ids = questionIds.slice(start, start + (Number(section.questionCount) || 0));
        start += ids.length;
        return { subject: section.subject, topic: section.topic, questionIds: ids, sectionIndex, sectionCount: sections.length };
    });
}

module.exports = { normalizeSections, splitAttemptSections, MAX_SECTIONS, COMPULSORY_SUBJECT, LABEL_SEPARATOR };
