// Replaceable pictures on the public pages (home page and exam login page).
// Admins upload a replacement in Admin Dashboard → Site Pictures; "Use original" goes back to the bundled file.
// Pages load each picture from /site-image/:key, which redirects to the replacement or the original.

const path = require("node:path");
const mongoose = require("mongoose");
const multer = require("multer");

const SITE_IMAGE_SLOTS = {
    home: { label: "Home page picture", defaultFile: "index.png" },
    login: { label: "Exam login (PIN) page picture", defaultFile: "login.png" }
};

const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const CLOUDINARY_FOLDER = "gracelight-cbt/site";

const siteImageSchema = new mongoose.Schema({
    key: { type: String, required: true, unique: true, enum: Object.keys(SITE_IMAGE_SLOTS) },
    publicId: { type: String, required: true },
    url: { type: String, required: true }
}, { timestamps: true });

const SiteImage = mongoose.model("SiteImage", siteImageSchema);

const siteImageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
    fileFilter(req, file, callback) {
        if (ALLOWED_TYPES.has(file.mimetype)) return callback(null, true);
        const error = new Error("Choose a JPG, PNG or WEBP picture.");
        error.code = "INVALID_FILE_TYPE";
        return callback(error);
    }
});

function slotFor(key) {
    return Object.prototype.hasOwnProperty.call(SITE_IMAGE_SLOTS, key) ? SITE_IMAGE_SLOTS[key] : null;
}

function deliveryUrl(cloudinary, publicId, version) {
    // Compressed, resized copy; the version makes browsers fetch the new picture after a replacement.
    return cloudinary.url(publicId, {
        secure: true,
        version,
        transformation: [{ width: 1600, crop: "limit", quality: "auto", fetch_format: "auto" }]
    });
}

async function destroyQuietly(cloudinary, publicId, logger) {
    if (!publicId || !publicId.startsWith(`${CLOUDINARY_FOLDER}/`)) return;
    try {
        await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
    } catch (error) {
        logger.error("Unable to delete replaced site picture from Cloudinary:", error.message);
    }
}

function registerSiteImageRoutes(app, { adminAuth, cloudinary, publicDir, logger = console }) {
    // Public: the picture for a slot (replacement if set, otherwise the original file).
    app.get("/site-image/:key", async (req, res) => {
        const slot = slotFor(req.params.key);
        if (!slot) return res.status(404).end();

        res.set("Cache-Control", "public, max-age=60");
        try {
            const record = await SiteImage.findOne({ key: req.params.key }).lean();
            if (record && record.url) return res.redirect(302, record.url);
        } catch (error) {
            logger.error("Unable to load site picture; using the original:", error.message);
        }
        return res.sendFile(path.join(publicDir, slot.defaultFile));
    });

    // Admin: list all slots with their current state.
    app.get("/admin/site-images", adminAuth.requireAdmin, async (req, res) => {
        try {
            const records = await SiteImage.find({}).lean();
            const byKey = new Map(records.map(record => [record.key, record]));
            const images = Object.entries(SITE_IMAGE_SLOTS).map(([key, slot]) => ({
                key,
                label: slot.label,
                replaced: byKey.has(key),
                url: byKey.has(key) ? byKey.get(key).url : `/${slot.defaultFile}`,
                updatedAt: byKey.has(key) ? byKey.get(key).updatedAt : null
            }));
            return res.json({ success: true, images });
        } catch (error) {
            logger.error("Unable to list site pictures:", error);
            return res.status(500).json({ success: false, message: "Unable to load site pictures." });
        }
    });

    // Admin: replace a slot's picture (multipart field "image").
    app.post("/admin/site-images/:key", adminAuth.requireAdmin, (req, res) => {
        const slot = slotFor(req.params.key);
        if (!slot) return res.status(404).json({ success: false, message: "Unknown picture." });

        siteImageUpload.single("image")(req, res, async uploadError => {
            if (uploadError) {
                const message = uploadError.code === "LIMIT_FILE_SIZE"
                    ? "This picture is larger than 10 MB. Choose a smaller one."
                    : uploadError.message || "Upload failed.";
                return res.status(400).json({ success: false, message });
            }
            if (!req.file) return res.status(400).json({ success: false, message: "Choose a picture to upload." });

            try {
                const dataUri = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
                const uploaded = await cloudinary.uploader.upload(dataUri, { folder: CLOUDINARY_FOLDER, resource_type: "image" });
                const url = deliveryUrl(cloudinary, uploaded.public_id, uploaded.version);

                const previous = await SiteImage.findOne({ key: req.params.key }).lean();
                await SiteImage.findOneAndUpdate(
                    { key: req.params.key },
                    { key: req.params.key, publicId: uploaded.public_id, url },
                    { upsert: true, new: true, runValidators: true }
                );
                if (previous && previous.publicId !== uploaded.public_id) {
                    await destroyQuietly(cloudinary, previous.publicId, logger);
                }

                return res.json({ success: true, key: req.params.key, url });
            } catch (error) {
                logger.error("Unable to replace site picture:", error);
                return res.status(500).json({ success: false, message: "Upload failed. Please try again." });
            }
        });
    });

    // Admin: go back to the original picture.
    app.delete("/admin/site-images/:key", adminAuth.requireAdmin, async (req, res) => {
        const slot = slotFor(req.params.key);
        if (!slot) return res.status(404).json({ success: false, message: "Unknown picture." });

        try {
            const previous = await SiteImage.findOneAndDelete({ key: req.params.key }).lean();
            if (previous) await destroyQuietly(cloudinary, previous.publicId, logger);
            return res.json({ success: true, key: req.params.key, url: `/${slot.defaultFile}` });
        } catch (error) {
            logger.error("Unable to restore original site picture:", error);
            return res.status(500).json({ success: false, message: "Unable to restore the original picture." });
        }
    });
}

module.exports = { registerSiteImageRoutes, SITE_IMAGE_SLOTS, SiteImage };
