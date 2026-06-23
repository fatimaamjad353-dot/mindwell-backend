// test-recommender.js
// Test script for MindWell Recommender System

const aiService = require('./src/services/ai.service');

async function testRecommender() {
    console.log('\n🧪 Testing MindWell Recommender System...\n');
    console.log('=' .repeat(60) + '\n');

    // ─── Sample Patient Data ──────────────────────
    const patientData = {
        patient_name: 'Test Patient',
        mood_logs: [
            { day: '2026-06-21', score: 4, emotion: 'Sad', note: 'Feeling down today' },
            { day: '2026-06-20', score: 5, emotion: 'Anxious', note: 'Worried about work' },
            { day: '2026-06-19', score: 3, emotion: 'Sad', note: 'Could not sleep' },
            { day: '2026-06-18', score: 6, emotion: 'Neutral', note: 'Okay day' },
            { day: '2026-06-17', score: 4, emotion: 'Anxious', note: 'Feeling overwhelmed' }
        ],
        chatbot_messages: [
            'I have been feeling very anxious lately',
            'I can\'t sleep at night',
            'I feel like I\'m losing control',
            'I need help with my anxiety'
        ],
        diagnosis: 'Anxiety',
        severity_score: 7,
        session_preference: 'video',
        language: 'English',
        top_n: 3
    };

    console.log('📝 Testing: Get Psychologist Recommendations');
    console.log(`   Patient: ${patientData.patient_name}`);
    console.log(`   Diagnosis: ${patientData.diagnosis}`);
    console.log(`   Severity: ${patientData.severity_score}/10`);
    console.log(`   Mood Logs: ${patientData.mood_logs.length} entries`);
    console.log(`   Chat Messages: ${patientData.chatbot_messages.length} messages`);
    console.log('\n' + '-'.repeat(40) + '\n');

    try {
        console.log('⏳ Calling recommender system...');
        const result = await aiService.getRecommendations(patientData);
        
        if (result.success) {
            console.log('✅ Recommendations Received!\n');
            
            // ─── Triage Summary ──────────────────────
            console.log('📊 TRIAGE SUMMARY:');
            console.log(`   Patient: ${result.triage_summary?.patient_name || 'N/A'}`);
            console.log(`   Diagnosis: ${result.triage_summary?.diagnosis || 'N/A'}`);
            console.log(`   Generated: ${result.triage_summary?.generated_at || 'N/A'}`);
            
            if (result.triage_summary?.mood_analysis) {
                console.log(`   Average Mood: ${result.triage_summary.mood_analysis.average_mood}/10`);
                console.log(`   Total Logs: ${result.triage_summary.mood_analysis.total_logs}`);
            }
            
            console.log(`   Risk Level: ${result.risk_level || 'N/A'}`);
            console.log(`   Action: ${result.action || 'N/A'}`);
            
            // ─── Psychologists ──────────────────────
            console.log('\n👨‍⚕️ TOP PSYCHOLOGISTS:');
            
            if (result.psychologists && result.psychologists.length > 0) {
                result.psychologists.forEach((psy, i) => {
                    console.log(`\n   ${i + 1}. ${psy.name}`);
                    console.log(`      Hospital: ${psy.hospital}`);
                    console.log(`      Specializations: ${psy.specializations.join(', ')}`);
                    console.log(`      Experience: ${psy.experience_years} years`);
                    console.log(`      Rating: ${psy.avg_rating}/5 (${psy.total_patients} patients)`);
                    console.log(`      Session Rate: PKR ${psy.session_rate.toLocaleString()}`);
                    console.log(`      Languages: ${psy.languages.join(', ')}`);
                    console.log(`      Session Types: ${psy.session_types.join(', ')}`);
                    console.log(`      Accepts Emergency: ${psy.accepts_emergency ? '✅ Yes' : '❌ No'}`);
                    console.log(`      Match Score: ${(psy.final_score * 100).toFixed(1)}%`);
                    console.log(`      Match Reason: ${psy.match_reason}`);
                });
            } else {
                console.log('   No psychologists matched.');
            }
            
            // ─── Self-Care Resources ──────────────────
            if (result.resources && result.resources.length > 0) {
                console.log('\n📚 SELF-CARE RESOURCES:');
                result.resources.forEach((resource, i) => {
                    console.log(`   ${i + 1}. ${resource}`);
                });
            }
            
            console.log('\n' + '='.repeat(60));
            console.log('✅ Recommender Test Complete!\n');
            
        } else {
            console.log('❌ Error from recommender:', result.error);
        }
    } catch (error) {
        console.error('❌ Test failed:', error.message);
        console.error('Stack:', error.stack);
    }
}

// Run the test
testRecommender().catch(console.error);