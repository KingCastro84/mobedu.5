
import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Manual .env parser
function loadEnv() {
    try {
        const envPath = path.resolve(process.cwd(), '.env');
        const envContent = fs.readFileSync(envPath, 'utf8');
        const env = {};
        envContent.split('\n').forEach(line => {
            const parts = line.split('=');
            if (parts.length >= 2) {
                const key = parts[0].trim();
                const value = parts.slice(1).join('=').trim();
                env[key] = value;
            }
        });
        return env;
    } catch (e) {
        console.error("Could not read .env file:", e.message);
        return {};
    }
}

async function run() {
    console.log("--- Supabase Setup Script ---");

    // Config
    const env = loadEnv();
    const SU_KEY = env['VITE_SUPABASE_KEY'];
    const SU_URL = 'https://jtkftzixnoltxsmoklul.supabase.co';

    if (!SU_KEY) {
        console.error("ERROR: VITE_SUPABASE_KEY not found in .env");
        return;
    }

    const supabase = createClient(SU_URL, SU_KEY);

    // 1. Seed Schools
    console.log("\n1. Checking Schools...");
    const { data: schools, error: schoolCheckError } = await supabase.from('schools').select('count');

    if (schoolCheckError) {
        console.error("Error checking schools:", schoolCheckError);
    } else {
        // We really want the COUNT, but select('count') returns data normally.
        // Let's just fetch all (dataset is small)
        const { data: currentSchools } = await supabase.from('schools').select('*');

        if (!currentSchools || currentSchools.length === 0) {
            console.log("Seeding Schools...");
            const { error: insertError } = await supabase.from('schools').insert([
                { name: 'Greenwood High', location: 'Nairobi', students: 1200, rating: 4.8, shared_exams: 15 },
                { name: 'Sunnydale Academy', location: 'Mombasa', students: 850, rating: 4.5, shared_exams: 8 },
                { name: 'Metropolis High', location: 'Kisumu', students: 1500, rating: 4.9, shared_exams: 22 }
            ]);

            if (insertError) console.error("Failed to seed schools:", insertError);
            else console.log("Schools seeded successfully!");
        } else {
            console.log(`Schools already exist (${currentSchools.length} found). Skipping.`);
        }
    }

    // 2. Create Storage Bucket
    console.log("\n2. Checking Storage Bucket 'exam-papers'...");
    const { data: buckets, error: bucketError } = await supabase.storage.listBuckets();

    if (bucketError) {
        console.error("Error listing buckets:", bucketError);
    } else {
        const bucketExists = buckets.find(b => b.name === 'exam-papers');
        if (bucketExists) {
            console.log("Bucket 'exam-papers' already exists.");
        } else {
            console.log("Creating bucket 'exam-papers'...");
            const { data, error: createError } = await supabase.storage.createBucket('exam-papers', {
                public: true,
                fileSizeLimit: 10485760, // 10MB
                allowedMimeTypes: ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
            });

            if (createError) {
                console.error("Failed to create bucket:", createError);
                console.warn("NOTE: You might not have permissions to create buckets with this key. Check Supabase Dashboard.");
            } else {
                console.log("Bucket 'exam-papers' created successfully!");
            }
        }
    }
}

run();
