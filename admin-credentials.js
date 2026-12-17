const AdminSetting = require("./AdminSetting");

const KEY = "admin";
// At most one reset email every 2 minutes, so the button cannot be used to flood the inbox.
const RESET_EMAIL_GAP_MS = 2 * 60 * 1000;

function createMongoAdminStore() {
    return {
        async load() {
            const doc = await AdminSetting.findOne({ key: KEY }).lean();
            return doc ? { passwordHash: doc.passwordHash || null, passwordVersion: doc.passwordVersion || 0 } : null;
        },

        async setPassword(passwordHash) {
            const doc = await AdminSetting.findOneAndUpdate(
                { key: KEY },
                { $set: { passwordHash }, $inc: { passwordVersion: 1 }, $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } },
                { upsert: true, new: true }
            );
            return doc.passwordVersion;
        },

        async saveResetToken(tokenHash, expiresAt, nowMs) {
            const update = { $set: { resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt, resetRequestedAt: new Date(nowMs) } };
            const doc = await AdminSetting.findOneAndUpdate(
                {
                    key: KEY,
                    $or: [
                        { resetRequestedAt: { $exists: false } },
                        { resetRequestedAt: null },
                        { resetRequestedAt: { $lt: new Date(nowMs - RESET_EMAIL_GAP_MS) } }
                    ]
                },
                update,
                { new: true }
            );
            if (doc) return true;
            if (await AdminSetting.exists({ key: KEY })) return false; // a link was sent moments ago
            try {
                await AdminSetting.create({ key: KEY, resetTokenHash: tokenHash, resetTokenExpiresAt: expiresAt, resetRequestedAt: new Date(nowMs) });
                return true;
            } catch (error) {
                if (error && error.code === 11000) return false;
                throw error;
            }
        },

        async resetWithToken(tokenHash, passwordHash, nowMs) {
            const doc = await AdminSetting.findOneAndUpdate(
                { key: KEY, resetTokenHash: tokenHash, resetTokenExpiresAt: { $gt: new Date(nowMs) } },
                { $set: { passwordHash }, $inc: { passwordVersion: 1 }, $unset: { resetTokenHash: 1, resetTokenExpiresAt: 1 } },
                { new: true }
            );
            return doc ? doc.passwordVersion : null;
        }
    };
}

module.exports = { createMongoAdminStore };
