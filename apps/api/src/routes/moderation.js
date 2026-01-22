const express = require("express");
const { ModerationCase } = require("@floverex/data-models");
const { createLogger } = require("@floverex/shared-logger");

const router = express.Router();
const logger = createLogger("FlovereX API - Moderation");

router.get("/cases", async (req, res, next) => {
  try {
    const { guildId, targetUserId, limit = 25, status } = req.query;

    const query = {};
    if (guildId) query.guildId = guildId;
    if (targetUserId) query.targetUserId = targetUserId;
    if (status) query.status = status;

    const cases = await ModerationCase.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    res.json({ data: cases });
  } catch (error) {
    next(error);
  }
});

router.post("/cases", async (req, res, next) => {
  try {
    const payload = req.body;

    if (!payload.guildId || !payload.targetUserId || !payload.moderatorId) {
      return res.status(400).json({
        error:
          "guildId, targetUserId, and moderatorId are required to create a case.",
      });
    }

    const latestCase = await ModerationCase.findOne({
      guildId: payload.guildId,
    })
      .sort({ caseNumber: -1 })
      .lean();

    const nextCaseNumber = latestCase ? latestCase.caseNumber + 1 : 1;

    const moderationCase = await ModerationCase.create({
      ...payload,
      caseNumber: nextCaseNumber,
    });

    logger.info(
      {
        caseNumber: moderationCase.caseNumber,
        guildId: moderationCase.guildId,
      },
      "Created moderation case",
    );

    res.status(201).json({ data: moderationCase });
  } catch (error) {
    next(error);
  }
});

router.patch("/cases/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const moderationCase = await ModerationCase.findByIdAndUpdate(id, updates, {
      new: true,
    });

    if (!moderationCase) {
      return res.status(404).json({ error: "Case not found" });
    }

    res.json({ data: moderationCase });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
