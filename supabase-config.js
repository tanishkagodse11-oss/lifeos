console.log("Checking Supabase library...");

if (!window.supabase) {
    console.error("Supabase library is missing.");
} else {
    console.log("Supabase library loaded.");

    window.supabaseClient = window.supabase.createClient(
        "https://onwyatdstxrwbhfeqiyc.supabase.co",
        "sb_publishable_npBH0iiA6APMY1eM6yd_nQ_jPnQvvtx"
    );

    console.log("Supabase client created:", !!window.supabaseClient);
}