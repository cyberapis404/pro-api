const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const api = require("./routes/api");

const app = express();
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(cors());
app.use(express.json({ limit: "1mb" }));
app.use("/", api);

app.use((err, req, res, next) => {
  console.error("API error:", err.message);
  res.status(err.status || 500).json({
    success: false,
    message: err.status && err.status < 500 ? err.message : "Internal server error"
  });
});

if (require.main === module) {
  const port = process.env.PORT || 3000;
  app.listen(port, () => console.log(`Cyber GitHub Media API running on ${port}`));
}
module.exports = app;
