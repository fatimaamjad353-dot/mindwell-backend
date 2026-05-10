const Session = require('../models/Session');
const Psychiatrist = require('../models/Psychiatrist');
const Patient = require('../models/Patient');

// ─── SEARCH PSYCHIATRISTS ─────────────────────────
const searchPsychiatrists = async (req, res) => {
  try {
    const { specialization, minRating, maxRate } = req.query;

    // Build filter
    let filter = { 
      accountStatus: 'Authorized',
      isAvailable: true 
    };

    if (specialization) {
      filter.specialization = {
        $regex: specialization,
        $options: 'i'
      };
    }

    if (minRating) {
      filter.rating = { $gte: parseFloat(minRating) };
    }

    if (maxRate) {
      filter.sessionRate = { $lte: parseFloat(maxRate) };
    }

    const psychiatrists = await Psychiatrist.find(filter)
      .select('-password -twoFactorSecret');

    res.status(200).json({
      success: true,
      count: psychiatrists.length,
      data: psychiatrists
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET PSYCHIATRIST PROFILE ─────────────────────
const getPsychiatristProfile = async (req, res) => {
  try {
    const psychiatrist = await Psychiatrist.findById(
      req.params.id
    ).select('-password -twoFactorSecret');

    if (!psychiatrist) {
      return res.status(404).json({
        success: false,
        message: 'Psychiatrist not found'
      });
    }

    res.status(200).json({
      success: true,
      data: psychiatrist
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── BOOK SESSION ─────────────────────────────────
const bookSession = async (req, res) => {
  try {
    const {
      psychiatristId,
      dateTime,
      sessionType,
      notes
    } = req.body;

    if (!psychiatristId || !dateTime || !sessionType) {
      return res.status(400).json({
        success: false,
        message: 'Please provide psychiatrist, date and session type'
      });
    }

    // Check psychiatrist exists
    const psychiatrist = await Psychiatrist.findById(
      psychiatristId
    );

    if (!psychiatrist) {
      return res.status(404).json({
        success: false,
        message: 'Psychiatrist not found'
      });
    }

    if (psychiatrist.accountStatus !== 'Authorized') {
      return res.status(400).json({
        success: false,
        message: 'Psychiatrist is not available'
      });
    }

    // Check if slot already booked
    const existingSession = await Session.findOne({
      psychiatristId,
      dateTime: new Date(dateTime),
      status: { $in: ['Pending', 'Confirmed'] }
    });

    if (existingSession) {
      return res.status(400).json({
        success: false,
        message: 'This time slot is already booked'
      });
    }

    // Create session
    const session = await Session.create({
      patientId: req.user._id,
      psychiatristId,
      dateTime: new Date(dateTime),
      sessionType,
      agreedRate: psychiatrist.sessionRate,
      notes
    });

    // Populate details
    const populatedSession = await Session.findById(
      session._id
    )
      .populate('psychiatristId', 'name specialization sessionRate')
      .populate('patientId', 'name email');

    res.status(201).json({
      success: true,
      message: 'Session booked successfully',
      data: populatedSession
    });

  } catch (error) {
    console.error('Book Session Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET MY SESSIONS (PATIENT) ────────────────────
const getMySessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      patientId: req.user._id
    })
      .populate('psychiatristId', 'name specialization rating')
      .sort({ dateTime: -1 });

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET SESSION DETAILS ──────────────────────────
const getSessionDetails = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate('psychiatristId', 'name specialization rating sessionRate')
      .populate('patientId', 'name email');

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    res.status(200).json({
      success: true,
      data: session
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── CANCEL SESSION ───────────────────────────────
const cancelSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    // Check ownership
    if (session.patientId.toString() !==
        req.user._id.toString()) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized to cancel this session'
      });
    }

    if (session.status === 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel a completed session'
      });
    }

    session.status = 'Cancelled';
    await session.save();

    res.status(200).json({
      success: true,
      message: 'Session cancelled successfully',
      data: session
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── RATE SESSION ─────────────────────────────────
const rateSession = async (req, res) => {
  try {
    const { rating, feedback } = req.body;

    if (!rating) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a rating'
      });
    }

    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    if (session.status !== 'Completed') {
      return res.status(400).json({
        success: false,
        message: 'Can only rate completed sessions'
      });
    }

    // Update session rating
    session.patientRating = rating;
    session.patientFeedback = feedback || '';
    await session.save();

    // Update psychiatrist average rating
    const allSessions = await Session.find({
      psychiatristId: session.psychiatristId,
      patientRating: { $ne: null }
    });

    const avgRating = allSessions.reduce(
      (sum, s) => sum + s.patientRating, 0
    ) / allSessions.length;

    await Psychiatrist.findByIdAndUpdate(
      session.psychiatristId,
      { rating: avgRating.toFixed(1) }
    );

    res.status(200).json({
      success: true,
      message: 'Session rated successfully',
      data: session
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── PSYCHIATRIST: GET MY SESSIONS ────────────────
const getPsychiatristSessions = async (req, res) => {
  try {
    const sessions = await Session.find({
      psychiatristId: req.user._id
    })
      .populate('patientId', 'name email')
      .sort({ dateTime: -1 });

    res.status(200).json({
      success: true,
      count: sessions.length,
      data: sessions
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── PSYCHIATRIST: UPDATE SESSION STATUS ──────────
const updateSessionStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({
        success: false,
        message: 'Session not found'
      });
    }

    // Check ownership
    if (session.psychiatristId.toString() !==
        req.user._id.toString()) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized'
      });
    }

    session.status = status;
    await session.save();

    res.status(200).json({
      success: true,
      message: `Session ${status} successfully`,
      data: session
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  searchPsychiatrists,
  getPsychiatristProfile,
  bookSession,
  getMySessions,
  getSessionDetails,
  cancelSession,
  rateSession,
  getPsychiatristSessions,
  updateSessionStatus
};