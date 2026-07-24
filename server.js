const express = require("express");
const { processVisit } = require("./pipeline");
const cernerWriteback = require("./cerner_writeback");

const app = express();
app.use(express.static(__dirname));
app.use(cernerWriteback);
app.use("/api/visits", express.raw({ type: "audio/webm", limit: "100mb" }));

app.post("/api/visits", async (req, res) => {
  try {
    const result = await processVisit(req.body);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`cerner-soap-scribe listening on :${port}`));
