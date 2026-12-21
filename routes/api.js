const router = require("express").Router();
const media = require("../controllers/githubMedia");

router.get("/", media.home);
router.get("/health", media.health);
router.get("/info", media.info);
router.get("/search", media.search);

// List endpoints return API-proxy URLs. Private GitHub credentials stay server-side.
router.get("/video", media.randomVideo);
router.get("/video/all", media.allVideos);
router.get("/audio", media.randomAudio);
router.get("/audio/all", media.allAudio);
router.get("/image", media.randomImage);
router.get("/image/all", media.allImages);
router.get("/text", media.randomText);
router.get("/text/all", media.allTexts);

// Read/play/download a single private-repository file through this API.
router.get("/file/:type/*", media.serveFile);
router.get("/text/read/*", media.serveText);

module.exports = router;
