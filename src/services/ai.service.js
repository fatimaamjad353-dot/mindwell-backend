// src/services/ai.service.js
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

// ─── Paths ──────────────────────────────────────────
const PYTHON_SCRIPT_PATH = path.join(__dirname, '../ai-models/faq_wrapper.py');
const RECOMMENDER_PATH = path.join(__dirname, '../ai-models/recommender_wrapper.py');

// ─── Language Detection ────────────────────────────
const detectLanguage = (text) => {
  const arabicRegex = /[\u0600-\u06FF]/;
  
  if (arabicRegex.test(text)) {
    return 'arabic';
  }
  
  const romanUrduWords = [
    'hai', 'hum', 'ap', 'main', 'ho', 'ka', 'se', 'ko', 'ne', 
    'tha', 'thi', 'the', 'ki', 'ka', 'ho', 'hain', 'hun',
    'aap', 'mein', 'aur', 'or', 'kya', 'kahan', 'kyun'
  ];
  
  const words = text.toLowerCase().split(' ');
  const urduCount = words.filter(word => romanUrduWords.includes(word)).length;
  
  if (urduCount >= 2) {
    return 'roman_urdu';
  }
  
  return 'english';
};

// ─── Call Python FAQ Model ─────────────────────────
const getFAQAnswer = (question, language = 'english') => {
  return new Promise((resolve) => {
    const escapedQuestion = question.replace(/"/g, '\\"').replace(/\n/g, ' ');
    const command = `python "${PYTHON_SCRIPT_PATH}" "${escapedQuestion}" "${language}"`;
    
    exec(command, { timeout: 10000 }, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Python script error: ${error.message}`);
        resolve({
          success: false,
          error: error.message,
          answer: null
        });
        return;
      }
      
      if (stderr) {
        console.error(`⚠️ Python stderr: ${stderr}`);
      }
      
      try {
        const result = JSON.parse(stdout);
        resolve({
          success: true,
          ...result
        });
      } catch (parseError) {
        console.error(`❌ Failed to parse Python output: ${parseError}`);
        resolve({
          success: false,
          error: 'Failed to parse AI response',
          answer: null
        });
      }
    });
  });
};

// ─── Intent Recognition ────────────────────────────
const recognizeIntent = (message) => {
  const msg = message.toLowerCase();

  if (msg.includes('hello') || msg.includes('hi') || msg.includes('hey') || msg.includes('assalam')) 
    return 'greeting';

  if (msg.includes('suicide') || msg.includes('kill myself') || msg.includes('end my life') || 
      msg.includes('want to die') || msg.includes('self harm') || msg.includes('hurt myself')) 
    return 'crisis';

  if (msg.includes('anxious') || msg.includes('anxiety') || msg.includes('panic') || 
      msg.includes('worried') || msg.includes('nervous')) 
    return 'anxiety';

  if (msg.includes('depress') || msg.includes('hopeless') || msg.includes('worthless') || 
      msg.includes('empty') || msg.includes('no point')) 
    return 'depression';

  if (msg.includes('stress') || msg.includes('overwhelm') || msg.includes('pressure') || msg.includes('burnout')) 
    return 'stress';

  if (msg.includes('how am i') || msg.includes('my mood') || msg.includes('feeling') || msg.includes('emotion')) 
    return 'mood_checkin';

  if (msg.includes('therapist') || msg.includes('doctor') || msg.includes('professional') || 
      msg.includes('help me') || msg.includes('session')) 
    return 'therapy_request';

  if (msg.includes('cope') || msg.includes('strategy') || msg.includes('exercise') || 
      msg.includes('breathing') || msg.includes('relax')) 
    return 'coping_strategy';

  if (msg.includes('bye') || msg.includes('goodbye') || msg.includes('thank') || msg.includes('later')) 
    return 'farewell';

  return 'general';
};

// ─── Generate Fallback Responses ───────────────────
const generateFallbackResponse = (intent, patientName) => {
  const name = patientName || 'there';
  
  const responses = {
    greeting: `Hello ${name}! 👋 I am your MindWell AI Coach. I am here to support you. How are you feeling today?`,

    mood_checkin: `I am here to listen. Can you tell me more about how you are feeling right now? You can rate your mood from 1-10 if you like.`,

    crisis: `I am really concerned about what you just shared. You are not alone and help is available right now. Please reach out to a crisis helpline immediately: Pakistan: 0317-4288665. I am also notifying a therapist to reach out to you. 💙`,

    anxiety: `I understand you are feeling anxious. Let's try a quick breathing exercise:
    
    1. Breathe in slowly for 4 counts 
    2. Hold for 4 counts
    3. Breathe out for 4 counts
    4. Repeat 4 times
    
    This is called Box Breathing and it can help calm your nervous system.`,

    depression: `I hear you and I want you to know that what you are feeling is valid. Depression can feel very heavy but you do not have to face it alone. 
    
    Some things that might help:
    • Try to get some sunlight today
    • Reach out to someone you trust
    • Do one small thing that used to make you happy
    
    Would you like me to connect you with a therapist?`,

    stress: `Stress can be really overwhelming. Let's work through this together.
    
    Quick stress relief tips:
    • Take 5 deep breaths right now
    • Write down what is stressing you
    • Break big problems into smaller steps
    • Take a 10 minute walk`,

    coping_strategy: `Here are some evidence-based coping strategies:

    🧘 Mindfulness: Focus on the present moment
    💨 Deep Breathing: 4-7-8 breathing technique
    📝 Journaling: Write your thoughts and feelings
    🏃 Exercise: Even a short walk helps
    🎵 Music therapy: Listen to calming music`,

    therapy_request: `It's great that you are considering professional help. That takes courage! 
    
    In MindWell you can:
    • Browse verified therapists
    • Book audio or video sessions
    • Chat securely with professionals`,

    farewell: `Take care of yourself! Remember I am always here when you need to talk. 
    You are stronger than you think. 💙 Goodbye!`,

    general: `Thank you for sharing that with me. I am here to listen and support you. 
    Can you tell me more about how you have been feeling lately?`
  };

  return responses[intent] || responses.general;
};

// ─── Calculate Risk Level ──────────────────────────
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

// ─── Process AI Message ────────────────────────────
const processAIMessage = async (message, patientName, chatHistory = []) => {
  const language = detectLanguage(message);
  console.log(`🌐 Detected language: ${language}`);

  let faqAnswer = null;
  let faqSuccess = false;
  
  try {
    const result = await getFAQAnswer(message, language);
    if (result.success && result.answer) {
      faqAnswer = result.answer;
      faqSuccess = true;
      console.log(`✅ FAQ model returned answer`);
    }
  } catch (error) {
    console.error(`❌ FAQ model error: ${error.message}`);
  }

  const intent = recognizeIntent(message);

  let aiResponse;
  let usedFAQ = false;

  if (faqSuccess && faqAnswer && faqAnswer !== 'No answer found.') {
    aiResponse = faqAnswer;
    usedFAQ = true;
  } else {
    aiResponse = generateFallbackResponse(intent, patientName);
  }

  if (intent === 'crisis') {
    aiResponse = generateFallbackResponse('crisis', patientName);
    usedFAQ = false;
  }

  const riskLevel = calculateRiskLevel(intent, chatHistory);

  return {
    intent,
    language,
    aiResponse,
    usedFAQ,
    riskLevel,
    escalatedToHuman: riskLevel === 'High' || intent === 'crisis',
    detectedLanguage: language
  };
};

// ─── RECOMMENDER SYSTEM ─────────────────────────────

/**
 * Get psychologist recommendations
 * @param {Object} patientData - Patient data for triage
 * @returns {Promise<Object>} - Recommendations
 */
const getRecommendations = (patientData) => {
  return new Promise((resolve, reject) => {
    const inputData = {
      patient_name: patientData.patient_name || 'Patient',
      mood_logs: patientData.mood_logs || [],
      chatbot_messages: patientData.chatbot_messages || [],
      diagnosis: patientData.diagnosis || 'Anxiety',
      severity_score: patientData.severity_score || 5,
      session_preference: patientData.session_preference || 'video',
      language: patientData.language || 'English',
      top_n: patientData.top_n || 3
    };
    
    console.log('📤 Sending to recommender:', JSON.stringify(inputData, null, 2));
    
    const command = `python "${RECOMMENDER_PATH}"`;
    
    const pythonProcess = exec(command, { timeout: 30000 }, (error, stdout, stderr) => {
      if (error) {
        console.error(`❌ Recommender error: ${error.message}`);
        reject({
          success: false,
          error: error.message,
          message: 'Failed to get recommendations'
        });
        return;
      }
      
      if (stderr) {
        console.error(`⚠️ Recommender stderr: ${stderr}`);
      }
      
      try {
        const result = JSON.parse(stdout);
        resolve(result);
      } catch (parseError) {
        console.error(`❌ Failed to parse recommender output: ${parseError}`);
        console.error(`📄 Raw output: ${stdout}`);
        reject({
          success: false,
          error: 'Failed to parse recommender response',
          rawOutput: stdout
        });
      }
    });
    
    pythonProcess.stdin.write(JSON.stringify(inputData));
    pythonProcess.stdin.end();
  });
};

/**
 * Get self-care resources based on diagnosis
 */
const getSelfCareResources = (diagnosis) => {
  const resources = {
    'Anxiety': [
      '4-7-8 Breathing (Inhale 4s, Hold 7s, Exhale 8s)',
      'Worry Journal – write then challenge anxious thoughts',
      'Grounding: Name 5 things you can see right now',
      'Progressive Muscle Relaxation – 10 min guided audio'
    ],
    'Depression': [
      'Behavioral Activation – schedule one enjoyable activity',
      'Mood diary – track emotions every morning',
      '10-minute walk outside (sunlight boosts serotonin)',
      'CBT thought record – challenge negative automatic thoughts'
    ],
    'Bipolar': [
      'Sleep hygiene checklist – consistent sleep is critical',
      'Mood chart – track highs and lows daily',
      'Avoid caffeine and alcohol during mood episodes',
      'Crisis safety plan – identify your early warning signs'
    ],
    'Schizophrenia': [
      'Reality testing worksheet',
      'Medication reminder – set daily alarms',
      'Contact your assigned case manager immediately',
      'Reduce high-stimulation environments'
    ],
    'OCD': [
      'ERP – delay rituals by 5 minutes each time',
      'Ritual log – track when and why rituals happen',
      'Mindfulness meditation for intrusive thoughts',
      'Thought defusion: "I notice I am having the thought that..."'
    ],
    'Trauma': [
      'Safe place visualization – guided imagery exercise',
      'Grounding – feel your feet firmly on the floor',
      'Write a letter to your past self',
      'EMDR self-help resource guide'
    ],
    'ADHD': [
      'Pomodoro – 25 min focus, 5 min break',
      'Task breakdown – split big tasks into micro-steps',
      'Body doubling – work alongside someone virtually',
      'Daily priority list – identify your ONE most important task'
    ],
    'Addiction': [
      'Urge surfing – ride the craving, it passes in 20 min',
      'Trigger identification worksheet',
      'HALT check – Hungry, Angry, Lonely, Tired?',
      'NA/AA meeting finder for your area'
    ],
    'Grief': [
      'Grief journal – write a memory of your loved one',
      'Allow yourself to cry – grief must be expressed',
      'Self-compassion break – treat yourself as a good friend',
      'Create a small memorial ritual to honor the loss'
    ],
    'Insomnia': [
      'Sleep restriction – only go to bed when sleepy',
      'No screens 1 hour before bed',
      'Body scan relaxation – toes to head slowly',
      'Consistent wake time even on weekends'
    ],
    'Social Anxiety': [
      'Hierarchy of feared situations – start with easiest',
      'Positive self-talk cards – write 3 encouraging statements',
      'Role-play social scenarios with a trusted friend',
      'Post-event processing – challenge self-criticism after events'
    ],
    'Eating Issues': [
      'Mindful eating – one meal slowly without distractions',
      'Hunger & fullness scale – rate before and after meals',
      'Body neutrality affirmations',
      'Meal support plan – eat with a trusted person'
    ]
  };
  
  return resources[diagnosis] || [
    'Practice deep breathing exercises',
    'Reach out to a trusted friend or family member',
    'Write down your thoughts and feelings',
    'Take a break and do something you enjoy'
  ];
};

module.exports = {
  detectLanguage,
  getFAQAnswer,
  recognizeIntent,
  generateFallbackResponse,
  calculateRiskLevel,
  processAIMessage,
  getRecommendations,        // ← Added!
  getSelfCareResources       // ← Added!
};