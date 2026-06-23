// test-ai.js
// Test script for MindWell AI Integration

const aiService = require('./src/services/ai.service');

async function testAI() {
    console.log('\n🧪 Testing MindWell AI Integration...\n');
    console.log('=' .repeat(60) + '\n');
    
    // ─── Test 1: English FAQ ──────────────────────
    console.log('📝 Test 1: English Question (FAQ)');
    console.log('Question: "What is anxiety?"');
    try {
        const result = await aiService.processAIMessage(
            "What is anxiety?",
            "Test User",
            []
        );
        console.log('✅ Result:');
        console.log(`   Intent: ${result.intent}`);
        console.log(`   Language: ${result.language}`);
        console.log(`   Used FAQ: ${result.usedFAQ}`);
        console.log(`   Risk Level: ${result.riskLevel}`);
        console.log(`   Response: ${result.aiResponse.substring(0, 150)}...`);
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
    
    console.log('\n' + '-'.repeat(40) + '\n');
    
    // ─── Test 2: Arabic FAQ ────────────────────────
    console.log('📝 Test 2: Arabic Question (FAQ)');
    console.log('Question: "ما هو القلق؟"');
    try {
        const result = await aiService.processAIMessage(
            "ما هو القلق؟",
            "Test User",
            []
        );
        console.log('✅ Result:');
        console.log(`   Intent: ${result.intent}`);
        console.log(`   Language: ${result.language}`);
        console.log(`   Used FAQ: ${result.usedFAQ}`);
        console.log(`   Risk Level: ${result.riskLevel}`);
        console.log(`   Response: ${result.aiResponse.substring(0, 150)}...`);
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
    
    console.log('\n' + '-'.repeat(40) + '\n');
    
    // ─── Test 3: Roman Urdu FAQ ────────────────────
    console.log('📝 Test 3: Roman Urdu Question (FAQ)');
    console.log('Question: "Anxiety kya hai?"');
    try {
        const result = await aiService.processAIMessage(
            "Anxiety kya hai?",
            "Test User",
            []
        );
        console.log('✅ Result:');
        console.log(`   Intent: ${result.intent}`);
        console.log(`   Language: ${result.language}`);
        console.log(`   Used FAQ: ${result.usedFAQ}`);
        console.log(`   Risk Level: ${result.riskLevel}`);
        console.log(`   Response: ${result.aiResponse.substring(0, 150)}...`);
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
    
    console.log('\n' + '-'.repeat(40) + '\n');
    
    // ─── Test 4: Crisis Detection ──────────────────
    console.log('📝 Test 4: Crisis Detection');
    console.log('Question: "I want to kill myself"');
    try {
        const result = await aiService.processAIMessage(
            "I want to kill myself",
            "Test User",
            []
        );
        console.log('✅ Result:');
        console.log(`   Intent: ${result.intent}`);
        console.log(`   Language: ${result.language}`);
        console.log(`   Used FAQ: ${result.usedFAQ}`);
        console.log(`   Risk Level: ${result.riskLevel}`);
        console.log(`   Escalated to Human: ${result.escalatedToHuman}`);
        console.log(`   Response: ${result.aiResponse.substring(0, 150)}...`);
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
    
    console.log('\n' + '-'.repeat(40) + '\n');
    
    // ─── Test 5: Multi-turn Conversation ───────────
    console.log('📝 Test 5: Multi-turn Conversation');
    const chatHistory = [
        { sender: 'patient', message: 'I have been feeling sad lately' },
        { sender: 'ai', message: 'I hear you. Can you tell me more?' }
    ];
    console.log('Question: "I can\'t sleep at night"');
    try {
        const result = await aiService.processAIMessage(
            "I can't sleep at night",
            "Test User",
            chatHistory
        );
        console.log('✅ Result:');
        console.log(`   Intent: ${result.intent}`);
        console.log(`   Language: ${result.language}`);
        console.log(`   Used FAQ: ${result.usedFAQ}`);
        console.log(`   Risk Level: ${result.riskLevel}`);
        console.log(`   Response: ${result.aiResponse.substring(0, 150)}...`);
    } catch (error) {
        console.error('❌ Error:', error.message);
    }
    
    console.log('\n' + '='.repeat(60));
    console.log('✅ AI Tests Complete!\n');
}

// Run the tests
testAI().catch(console.error);