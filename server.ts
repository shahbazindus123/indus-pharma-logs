import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { createClient } from "@supabase/supabase-js";

// Load environment variables
dotenv.config();

// Supabase client
const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_KEY!
);

// Ensure Gemini key exists
const geminiKey = process.env.GEMINI_API_KEY;

// Lazy initialize Gemini client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    if (!geminiKey) {
      console.warn("WARNING: GEMINI_API_KEY not set.");
    }
    aiClient = new GoogleGenAI({
      apiKey: geminiKey || "DUMMY_KEY",
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT) : 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // ANALYZE BILL ROUTE
  app.post("/api/analyze-bill", async (req, res) => {
    try {
      const { imageBase64, mimeType, apiKey } = req.body;
      if (!imageBase64) {
        return res.status(400).json({ error: "Missing bill image data." });
      }

      const keyToUse = apiKey || geminiKey;
      if (!keyToUse) {
        return res.status(503).json({
          error: "Gemini API key is not configured."
        });
      }

      const client = apiKey ? new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } }
      }) : getGeminiClient();

      let rawBase64 = imageBase64;
      if (imageBase64.includes(",")) {
        rawBase64 = imageBase64.split(",")[1];
      }

      const cleanMimeType = mimeType || "image/jpeg";

      const promptSystem = `
        You are a highly precise industrial logistics auditor at a secure factory & warehouse gatehouse.
        Your job is to read delivery challans, medical cargo receipts, pharmaceutical invoices, machinery slips, chemicals, items, general parcels, and gate passes.

        CRITICAL ERROR PREVENTION INSTRUCTIONS:
        1. NO MIXUPS: If the document contains pharmaceutical products, medicines, medicine names (e.g., tablet, capsule, vial, box, syrup, injection, injection boxes, generic drug names, brand medicines), general equipment, office supplies, or machinery, EXTRACT THEM LITERALLY.
        2. DO NOT categorize or convert medicines or general cargo into "Water Tankers", "Water Gallons", "Liters of Water", or "Nitrogen Gas" unless the document explicitly states "Water Tanker" or "Water Gallon" or "Nitrogen". If you see medical names like "Paracetamol", "Insulin", "Saline", "Ampicillin", etc., DO NOT write "Water" for them.
        3. LITERAL EXTRACTION: Read each line item with absolute literal precision. Extract exactly what is printed/written on the physical page.
        4. ZERO GUESSWORK: If you don't find high-fidelity information, output null or a clean empty string rather than guessing.
        5. MULTIPLE ITEMS: If there are multiple items listed in the invoice, retrieve all items with their respective quantities, sizes, and weights individually.

        JSON schema required:
        {
          "detectedBillType": "Medicine Invoice / Water Tanker slip / Material Gate Pass / etc",
          "supplierName": "Supplier company name",
          "challanNo": "Document Invoice or Challan No",
          "vehicleNo": "Vehicle plate number",
          "driverName": "Driver name or receiver name",
          "items": [
            {
              "itemName": "Specific item description",
              "quantity": "Amount count with units",
              "weight": "Total weight with units or null",
              "size": "Volume or packaging format or null"
            }
          ],
          "remarks": "Summary of other vital specifics"
        }

        Return ONLY the JSON text block starting with '{' and ending with '}'. No markdown.
      `;

      const response = await client.models.generateContent({
        model: "gemini-2.5-flash",
        contents: [
          { inlineData: { data: rawBase64, mimeType: cleanMimeType } },
          { text: promptSystem }
        ],
        config: { responseMimeType: "application/json" }
      });

      const extractedText = response.text || "{}";
      let resultObj;
      try {
        resultObj = JSON.parse(extractedText.trim());
      } catch (parseErr) {
        resultObj = { error: "AI response failed to parse", rawText: extractedText };
      }

      // ✅ SAVE TO SUPABASE
      const { error: dbError } = await supabase.from("bills").insert({
        detected_bill_type: resultObj.detectedBillType || null,
        supplier_name: resultObj.supplierName || null,
        challan_no: resultObj.challanNo || null,
        vehicle_no: resultObj.vehicleNo || null,
        driver_name: resultObj.driverName || null,
        items: resultObj.items || null,
        remarks: resultObj.remarks || null,
      });

      if (dbError) {
        console.error("❌ Supabase insert error:", dbError.message);
      } else {
        console.log("✅ Bill saved to Supabase!");
      }

      return res.json(resultObj);

    } catch (err: any) {
      console.error("Error analyzing bill:", err);
      return res.status(500).json({ error: err.message || "Failed processing image." });
    }
  });

  // Vite integration
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = __dirname;
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Gatekeeper Server listening on port ${PORT}`);
  });
}

startServer();