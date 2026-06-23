// src/controllers/ai.controller.js
const Chatbot = require('../models/Chatbot');
const MoodEntry = require('../models/MoodEntry');
const aiService = require('../services/ai.service');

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

        const patientName = req.user?.name || 'there';

        let chat;
        let chatHistory = [];

        if (chatId) {
            chat = await Chatbot.findById(chatId);
            if (!chat) {
                return res.status(404).json({
                    success: false,
                    message: 'Chat session not found'
                });
            }
            chatHistory = chat.messages || [];
        }

        // ─── Process message through AI Service ───
        const aiResult = await aiService.processAIMessage(
            message,
            patientName,
            chatHistory
        );

        // ─── Save to Database ──────────────────────
        if (chatId) {
            chat.messages.push({
                sender: 'patient',
                message: message
            });
            chat.messages.push({
                sender: 'ai',
                message: aiResult.aiResponse
            });

            chat.riskLevel = aiResult.riskLevel;
            chat.intent_recognition = aiResult.intent;
            chat.chat_text = message;
            chat.escalatedToHuman = aiResult.escalatedToHuman;
            chat.language = aiResult.language;
            chat.usedFAQ = aiResult.usedFAQ;

            await chat.save();

        } else {
            chat = await Chatbot.create({
                patientId: req.user._id,
                patientName: patientName,
                chat_text: message,
                intent_recognition: aiResult.intent,
                greeting: aiResult.intent === 'greeting' ? aiResult.aiResponse : '',
                riskLevel: aiResult.riskLevel,
                escalatedToHuman: aiResult.escalatedToHuman,
                language: aiResult.language,
                usedFAQ: aiResult.usedFAQ,
                messages: [
                    { sender: 'patient', message: message },
                    { sender: 'ai', message: aiResult.aiResponse }
                ]
            });
        }

        // ─── If crisis, create a mood entry ───
        if (aiResult.intent === 'crisis') {
            await MoodEntry.create({
                patientId: req.user._id,
                moodScore: 1,
                emotion: 'Scared',
                note: `Crisis detected: ${message.substring(0, 100)}`,
                moodType: 'evening',  // ← ADD THIS
                aiAnalysis: {
                    sentiment: 'negative',
                    riskLevel: 'High',
                    diagnosis: 'Crisis',
                    severity: 10
                }
            });
        }

        res.status(200).json({
            success: true,
            data: {
                chatId: chat._id,
                intent: aiResult.intent,
                riskLevel: aiResult.riskLevel,
                escalatedToHuman: aiResult.escalatedToHuman,
                aiResponse: aiResult.aiResponse,
                language: aiResult.language,
                usedFAQ: aiResult.usedFAQ,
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
        const latestChat = await Chatbot.findOne({
            patientId: req.user._id
        }).sort({ createdAt: -1 });

        const latestMood = await MoodEntry.findOne({
            patientId: req.user._id
        }).sort({ createdAt: -1 });

        let overallRisk = 'Low';
        let reasons = [];
        let recommendations = [];

        if (latestChat) {
            if (latestChat.riskLevel === 'High') {
                overallRisk = 'High';
                reasons.push('High risk detected in AI chat');
                recommendations.push('Immediate professional consultation is strongly recommended');
            } else if (latestChat.riskLevel === 'Medium') {
                if (overallRisk !== 'High') {
                    overallRisk = 'Medium';
                }
                reasons.push('Medium risk detected in AI chat');
                recommendations.push('Consider booking a therapy session soon');
            }
        }

        if (latestMood) {
            if (latestMood.aiAnalysis?.riskLevel === 'High') {
                overallRisk = 'High';
                reasons.push('High risk mood logged recently');
                recommendations.push('Immediate professional consultation is strongly recommended');
            }
        }

        if (recommendations.length === 0) {
            recommendations.push('Keep up your self care routine');
        }

        res.status(200).json({
            success: true,
            data: {
                overallRisk,
                reasons: reasons.length > 0 ? reasons : ['No significant risk detected'],
                recommendation: recommendations[0],
                recommendations: recommendations,
                latestMoodScore: latestMood?.moodScore || null,
                escalatedToHuman: latestChat?.escalatedToHuman || false,
                lastChatDate: latestChat?.createdAt || null,
                lastMoodDate: latestMood?.createdAt || null
            }
        });

    } catch (error) {
        console.error('Risk Score Error:', error.message);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};

// ─── END USER SESSION ──────────────────────────────
const endUser = async (req, res) => {
    try {
        const { userId } = req.params;
        
        const updatedChat = await Chatbot.findOneAndUpdate(
            { patientId: userId, endedAt: null },
            { endedAt: new Date() },
            { sort: { createdAt: -1 }, new: true }
        );

        res.status(200).json({
            success: true,
            message: 'User session ended successfully',
            data: updatedChat
        });

    } catch (error) {
        console.error('End User Error:', error.message);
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
    getRiskScore,
    endUser
};