const Chatbot = require('../models/Chatbot');
const MoodEntry = require('../models/MoodEntry');

// ─── Intent Recognition ───────────────────────────
const recognizeIntent = (message) => {
  const msg = message.toLowerCase();

  if (
    msg.includes('hello') ||
    msg.includes('hi') ||
    msg.includes('hey') ||
    msg.includes('assalam')
  ) return 'greeting';

  if (
    msg.includes('suicide') ||
    msg.includes('kill myself') ||
    msg.includes('end my life') ||
    msg.includes('want to die') ||
    msg.includes('self harm') ||
    msg.includes('hurt myself')
  ) return 'crisis';

  if (
    msg.includes('anxious') ||
    msg.includes('anxiety') ||
    msg.includes('panic') ||
    msg.includes('worried') ||
    msg.includes('nervous')
  ) return 'anxiety';

  if (
    msg.includes('depress') ||
    msg.includes('hopeless') ||
    msg.includes('worthless') ||
    msg.includes('empty') ||
    msg.includes('no point')
  ) return 'depression';

  if (
    msg.includes('stress') ||
    msg.includes('overwhelm') ||
    msg.includes('pressure') ||
    msg.includes('burnout')
  ) return 'stress';

  if (
    msg.includes('how am i') ||
    msg.includes('my mood') ||
    msg.includes('feeling') ||
    msg.includes('emotion')
  ) return 'mood_checkin';

  if (
    msg.includes('therapist') ||
    msg.includes('doctor') ||
    msg.includes('professional') ||
    msg.includes('help me') ||
    msg.includes('session')
  ) return 'therapy_request';

  if (
    msg.includes('cope') ||
    msg.includes('strategy') ||
    msg.includes('exercise') ||
    msg.includes('breathing') ||
    msg.includes('relax')
  ) return 'coping_strategy';

  if (
    msg.includes('bye') ||
    msg.includes('goodbye') ||
    msg.includes('thank') ||
    msg.includes('later')
  ) return 'farewell';

  return 'general';
};

// ─── Generate AI Response ─────────────────────────
const generateResponse = (intent, patientName) => {
  const name = patientName || 'there';
  const responses = {
    greeting: `Hello ${name}! 👋 I am your MindWell AI Coach. I am here to support you. How are you feeling today?`,

    mood_checkin: `I am here to listen. Can you tell me more about how you are feeling right now? You can rate your mood from 1-10 if you like.`,

    crisis: `I am really concerned about what you just shared. You are not alone and help is available right now. Please reach out to a crisis helpline immediately: Pakistan: 0317-4288665. I am also notifying a therapist to reach out to you. 💙`,

    anxiety: `I understand you are feeling anxious. Let us try a quick breathing exercise:
    
    1. Breathe in slowly for 4 counts 
    2. Hold for 4 counts
    3. Breathe out for 4 counts
    4. Repeat 4 times
    
    This is called Box Breathing and it can help calm your nervous system. How are you feeling after trying this?`,

    depression: `I hear you and I want you to know that what you are feeling is valid. Depression can feel very heavy but you do not have to face it alone. 
    
    Some things that might help:
    • Try to get some sunlight today
    • Reach out to someone you trust
    • Do one small thing that used to make you happy
    
    Would you like me to connect you with a therapist?`,

    stress: `Stress can be really overwhelming. Let us work through this together.
    
    Quick stress relief tips:
    • Take 5 deep breaths right now
    • Write down what is stressing you
    • Break big problems into smaller steps
    • Take a 10 minute walk
    
    What is the main thing stressing you out right now?`,

    coping_strategy: `Here are some evidence-based coping strategies:

    🧘 Mindfulness: Focus on the present moment
    💨 Deep Breathing: 4-7-8 breathing technique
    📝 Journaling: Write your thoughts and feelings
    🏃 Exercise: Even a short walk helps
    🎵 Music therapy: Listen to calming music
    
    Which of these would you like to try?`,

    therapy_request: `It is great that you are considering professional help. That takes courage! 
    
    In MindWell you can:
    • Browse verified therapists
    • Book audio or video sessions
    • Chat securely with professionals
    
    Would you like me to recommend a therapist based on your mood history?`,

    farewell: `Take care of yourself! Remember I am always here when you need to talk. 
    You are stronger than you think. 💙 Goodbye!`,

    general: `Thank you for sharing that with me. I am here to listen and support you. 
    Can you tell me more about how you have been feeling lately?`
  };

  return responses[intent] || responses.general;
};

// ─── Calculate Risk Level ─────────────────────────
const calculateRiskLevel = (intent, messages) => {
  if (intent === 'crisis') return 'High';

  const recentMessages = messages.slice(-5);
  const negativeCount = recentMessages.filter(m =>
    m.sender === 'patient' && (
      recognizeIntent(m.message) === 'depression' ||
      recognizeIntent(m.message) === 'anxiety' ||
      recognizeIntent(m.message) === 'crisis'
    )
  ).length;

  if (negativeCount >= 3) return 'High';
  if (negativeCount >= 1) return 'Medium';
  return 'Low';
};

// ─── SEND MESSAGE TO AI ───────────────────────────
const sendMessage = async (req, res) => {
  try {
    const { message, chatId } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a message'
      });
    }

    // Recognize intent
    const intent = recognizeIntent(message);

    // Generate AI response
    const aiResponse = generateResponse(
      intent,
      req.user.name
    );

    let chat;

    if (chatId) {
      // Continue existing chat
      chat = await Chatbot.findById(chatId);

      if (!chat) {
        return res.status(404).json({
          success: false,
          message: 'Chat session not found'
        });
      }

      // Add new messages
      chat.messages.push({
        sender: 'patient',
        message: message
      });
      chat.messages.push({
        sender: 'ai',
        message: aiResponse
      });

      // Update risk level
      chat.riskLevel = calculateRiskLevel(
        intent,
        chat.messages
      );
      chat.intent_recognition = intent;
      chat.chat_text = message;

      // Auto escalate if crisis
      if (chat.riskLevel === 'High') {
        chat.escalatedToHuman = true;
      }

      await chat.save();

    } else {
      // Start new chat session
      chat = await Chatbot.create({
        patientId: req.user._id,
        chat_text: message,
        intent_recognition: intent,
        greeting: intent === 'greeting' ? aiResponse : '',
        riskLevel: intent === 'crisis' ? 'High' : 'Low',
        escalatedToHuman: intent === 'crisis',
        messages: [
          { sender: 'patient', message: message },
          { sender: 'ai',     message: aiResponse }
        ]
      });
    }

    res.status(200).json({
      success: true,
      data: {
        chatId: chat._id,
        intent,
        riskLevel: chat.riskLevel,
        escalatedToHuman: chat.escalatedToHuman,
        aiResponse,
        messages: chat.messages
      }
    });

  } catch (error) {
    console.error('AI Chat Error:', error.message);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET CHAT HISTORY ─────────────────────────────
const getChatHistory = async (req, res) => {
  try {
    const chats = await Chatbot.find({
      patientId: req.user._id
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: chats.length,
      data: chats
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET SINGLE CHAT ──────────────────────────────
const getSingleChat = async (req, res) => {
  try {
    const chat = await Chatbot.findById(req.params.id);

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: 'Chat not found'
      });
    }

    res.status(200).json({
      success: true,
      data: chat
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

// ─── GET RISK SCORE ───────────────────────────────
const getRiskScore = async (req, res) => {
  try {
    // Get latest chat
    const latestChat = await Chatbot.findOne({
      patientId: req.user._id
    }).sort({ createdAt: -1 });

    // Get latest mood
    const latestMood = await MoodEntry.findOne({
      patientId: req.user._id
    }).sort({ createdAt: -1 });

    let overallRisk = 'Low';
    let reasons = [];

    if (latestChat) {
      if (latestChat.riskLevel === 'High') {
        overallRisk = 'High';
        reasons.push('High risk detected in AI chat');
      } else if (latestChat.riskLevel === 'Medium') {
        overallRisk = 'Medium';
        reasons.push('Medium risk detected in AI chat');
      }
    }

    if (latestMood) {
      if (latestMood.aiAnalysis.riskLevel === 'High') {
        overallRisk = 'High';
        reasons.push('High risk mood logged recently');
      }
    }

    const recommendation = overallRisk === 'High'
      ? 'Immediate professional consultation recommended'
      : overallRisk === 'Medium'
      ? 'Consider booking a therapy session soon'
      : 'Keep up your self care routine';

    res.status(200).json({
      success: true,
      data: {
        overallRisk,
        reasons,
        recommendation,
        latestMoodScore: latestMood?.moodScore || null,
        escalatedToHuman: latestChat?.escalatedToHuman || false
      }
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  sendMessage,
  getChatHistory,
  getSingleChat,
  getRiskScore
};