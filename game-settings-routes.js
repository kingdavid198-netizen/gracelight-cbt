// Play Games settings: a public read for the game pages, and admin-only read/save for the Games settings page.

const { GAME_INFO, GAME_KEYS, defaults, publicSettings, validate } = require("./game-settings");

function registerGameSettingsRoutes(app, { gameSettings, adminAuth, Question, databaseReady }) {
    // Which games are on, their timings and the Millionaire prizes. No subject lists.
    app.get("/game/settings", async (req, res) => {
        res.set("Cache-Control", "no-store");
        res.json({ success: true, ...publicSettings(await gameSettings.get()) });
    });

    app.get("/admin/game-settings", adminAuth.requireAdmin, async (req, res) => {
        try {
            const settings = await gameSettings.get(0); // always read fresh for the admin
            let subjects = [];
            if (await databaseReady) {
                const groups = await Question.aggregate([
                    { $group: { _id: "$subject", count: { $sum: 1 } } },
                    { $match: { _id: { $nin: [null, ""] } } },
                    { $sort: { _id: 1 } }
                ]);
                subjects = groups.map(group => ({ name: group._id, questions: group.count }));
            }
            res.set("Cache-Control", "no-store");
            res.json({
                success: true,
                settings,
                defaults: defaults(),
                games: GAME_KEYS.map(key => ({ key, ...GAME_INFO[key] })),
                subjects
            });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to load the game settings." });
        }
    });

    app.put("/admin/game-settings", adminAuth.requireAdmin, async (req, res) => {
        try {
            const result = validate(req.body);
            if (result.error) return res.status(400).json({ success: false, message: result.error });
            if (!await databaseReady) return res.status(503).json({ success: false, message: "The database is unavailable. Please try again shortly." });
            await gameSettings.save(result.settings);
            res.json({ success: true, settings: result.settings });
        } catch (error) {
            console.log(error);
            res.status(500).json({ success: false, message: "Unable to save the game settings." });
        }
    });
}

module.exports = { registerGameSettingsRoutes };
