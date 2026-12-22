const axios = require('axios');

const CANNOT_ANSWER_MARKER = 'I_CANNOT_ANSWER';

// Everything the AI is allowed to know. Keep this updated with your actual
// server rules, FAQ, and policies - the AI is instructed to ONLY answer
// using this information, never general knowledge, so it can't make things up.
const KNOWLEDGE_BASE = `
In-Game Guidelines
• 1. Realistic Roleplay
Players are expected to roleplay realistically at all times. Ignoring situations or acting in ways that break immersion is not allowed.

• 2. Random Killing (RDM)
Attacking or killing another player without a clear and valid roleplay reason is prohibited.

• 3. Vehicle Attacks (VDM)
Using your vehicle to intentionally harm other players or their vehicles without a roleplay reason is not allowed.

• 4. New Life Rule (NLR)
After your character dies and respawns, you may not return to the previous roleplay situation or remember events from it. Start a completely new scenario.

• 5. Respect Toward Players
All players must treat each other respectfully both in-game and in the community.

• 6. Realistic Avatars
Avatars used during roleplay should appear realistic. Animal avatars or extremely unrealistic body proportions are not permitted while roleplaying.

• 7. Do Not Interfere with Roleplays
If you are not part of a roleplay scene, you should not interrupt or involve yourself in it unless invited or properly integrated into the scenario.

• 8. Safe Zones
Weapons may not be used in designated safe zones. These areas are listed on the server’s restrictions page.

• 9. Proper Arrest Procedure
Officers must follow the proper arrest process. Do not use automatic arrest features from a distance; suspects must be brought to the jail area and placed near a cell before arresting.

• 10. Cop Baiting
Intentionally trying to provoke law enforcement into chasing you (such as repeatedly driving past them to start a pursuit) is not allowed.

• 11. Fear Roleplay (FRP)
If your character is placed in a dangerous situation, you must roleplay realistic fear and act accordingly.

• 12. Cuffing Procedure
Officers must announce their intention to cuff someone (for example, typing “-cuffs-”) and give a short moment before applying the cuffs.

• 13. Prohibited Roleplays
Certain roleplay topics are not allowed, including homelessness roleplay, drug roleplay, terrorism, NSFW or sexual content, self-harm-related scenarios, or anything that violates Roblox’s Terms of Service.

• 14. Booster-Only Equipment
Vehicles or weapons marked as booster-only on the restrictions page may only be used by players who have permission.

• 15. Restricted Uniforms and Liveries
Uniforms or vehicle liveries labeled as “WL” or “Whitelisted” are restricted and may only be used by authorized members.

• 16. Group Limits
Unofficial civilian groups may have a maximum of four members. Larger groups must be officially approved or whitelisted.

• 17. Civilian Occupations
Public civilian jobs are available to all players, provided they follow the rules and maintain realistic behavior.

• 18. Realistic Driving
Driving must remain realistic. Extremely reckless driving or excessive speeds should only occur during appropriate scenarios such as active pursuits.

• 19. Staff Command Abuse
Commands such as !mod or !help should only be used when assistance is actually needed. Misusing these commands may result in moderation.

• 20. Staff Interaction
During active roleplays, players should not interfere with staff performing administrative duties. Do not attack or disrupt staff members.

Final Notice
All players participating in Illinois State Roleplay must follow these rules. Staff may still take action against behavior that negatively impacts the roleplay experience, even if it is not specifically listed above.

For partnership please send the server you are representing and your ad. A staff member will be with you shortly. 

For staff fast passes, Please fill out the following information:

Server Name (If multiple, name all of them):

Member counts):

Your rank in each one:

Proof: (Attached)

Your activity out of 10:

Why do you want to become a staff member here at ILSRP?

You see a staff member abusing their authority, what will you do?

Using Al to fill these questions in will result in a denial as well as a possible staff blacklist, make sure to answer all questions to the best of your knowledge.
`;

async function askGemini(question) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
        return { answered: false, error: 'GEMINI_API_KEY is not set in your .env.' };
    }

    const prompt =
        `You are a support assistant for a Discord server. You may ONLY answer using the information provided below in "SERVER INFORMATION". ` +
        `Do not use any outside knowledge. If the answer to the question is not clearly covered by the information provided, ` +
        `respond with exactly this and nothing else: ${CANNOT_ANSWER_MARKER}\n\n` +
        `SERVER INFORMATION:\n${KNOWLEDGE_BASE}\n\n` +
        `QUESTION: ${question}\n\n` +
        `Answer clearly and concisely, in a friendly and professional tone, using only the information above.`;

    try {
        const res = await axios.post(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.7-flash:generateContent?key=${apiKey}`,
            {
                contents: [{ parts: [{ text: prompt }] }],
            },
            { headers: { 'Content-Type': 'application/json' } }
        );

        const text = res.data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

        if (!text || text.includes(CANNOT_ANSWER_MARKER)) {
            return { answered: false };
        }

        return { answered: true, text };
    } catch (error) {
        console.error('Error calling Gemini API:', error.response?.data || error.message);
        return { answered: false, error: 'Failed to reach the AI service.' };
    }
}

module.exports = { askGemini };