import { z } from "zod";

// The CSP (next.config.ts) has no 'unsafe-eval'. Zod probes for eval before
// compiling schemas; the probe fails safely but logs a CSP issue in the
// browser, so skip compiling altogether. Imported by the client components
// whose pages validate with Zod (checkout, Track Order, admin), not globally,
// so pages without forms don't download Zod.
z.config({ jitless: true });
