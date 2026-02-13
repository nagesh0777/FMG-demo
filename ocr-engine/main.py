from fastapi import FastAPI, UploadFile, File, HTTPException
import cv2
import numpy as np
from PIL import Image
from dotenv import load_dotenv
import io
import os
import json
import base64
import time
import traceback
from typing import List, Dict, Any, Optional

load_dotenv()

# Explicitly set Langfuse environment variables for SDK recognition
os.environ["LANGFUSE_PUBLIC_KEY"] = os.getenv("LANGFUSE_PUBLIC_KEY", "")
os.environ["LANGFUSE_SECRET_KEY"] = os.getenv("LANGFUSE_SECRET_KEY", "")
os.environ["LANGFUSE_HOST"] = os.getenv("LANGFUSE_HOST", "https://cloud.langfuse.com")

import logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_core.prompts import PromptTemplate
from langfuse.langchain import CallbackHandler
import re
from pdf2image import convert_from_bytes
from langchain_google_genai import ChatGoogleGenerativeAI

app = FastAPI(title="Agentic Pro Handwritten Extraction")

# Global Config
GROQ_MODEL = "llama-3.3-70b-versatile"
# Load all available Groq Keys
GROQ_KEYS = []
for i in range(1, 10):
    k = os.getenv(f"GROQ_API_KEY_{i}")
    if k: GROQ_KEYS.append(k)
# Fallback to legacy key if no numbered keys exist
if not GROQ_KEYS and os.getenv("GROQ_API_KEY"):
    GROQ_KEYS.append(os.getenv("GROQ_API_KEY"))

if not GROQ_KEYS:
    logger.error("No GROQ_API_KEY found in environment!")

GROQ_MODELS = ["llama-3.3-70b-versatile", "llama-3.1-70b-versatile", "llama-3.1-8b-instant"]

# Google Configuration
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

def create_llm(key: str, model: str):
    return ChatGroq(
        model=model,
        groq_api_key=key,
        temperature=0.1,
        max_tokens=4096
    )

def create_gemini_llm(key: str):
    return ChatGoogleGenerativeAI(
        model="gemini-1.5-flash",
        google_api_key=key,
        temperature=0.1,
        max_output_tokens=4096
    )

# Initialize Langfuse Handler (reads from environment variables)
try:
    langfuse_handler = CallbackHandler()
    logger.info(f"Langfuse initialized with Public Key prefix: {os.environ['LANGFUSE_PUBLIC_KEY'][:10]}")
except Exception as e:
    logger.error(f"Failed to initialize Langfuse CallbackHandler: {e}")
    langfuse_handler = None

current_key_index = 0
llm = create_llm(GROQ_KEYS[0], GROQ_MODELS[0]) if GROQ_KEYS else None

# ═══════════════════════════════════════════════════════════════════════
# ENTERPRISE LLM PROMPT — Full Cross-Document Intelligence Engine
# ═══════════════════════════════════════════════════════════════════════

ENTERPRISE_EXTRACTION_PROMPT = """
ROLE:
You are an enterprise-grade medical insurance document intelligence engine for a TPA (FMG).

Your responsibilities are:
1) Accurately extract structured data from OCR text.
2) Analyze both documents independently.
3) Perform cross-document consistency checks.
4) Organize the data in structured JSON.
5) Generate a short professional claim summary for carrier review.

You are NOT allowed to:
- Approve or reject claims.
- Apply business rules.
- Infer missing data.
- Fabricate values.
- Add commentary outside JSON.

Return ONLY valid JSON.

---------------------------------------------------
INPUT DATA TO PROCESS
---------------------------------------------------
{ocr_blocks}

---------------------------------------------------
STEP 1 – STRUCTURED EXTRACTION
---------------------------------------------------

Extract the following:

FROM CLAIM FORM:
- policy_number
- policy_id
- customer_name
- carrier_name
- policy_name
- patient_name
- relationship_to_policyholder
- hospital_name
- admission_date
- discharge_date
- claimed_amount
- claim_type

FROM HOSPITAL DOCUMENT:
- patient_name
- hospital_name
- admission_date
- discharge_date
- diagnosis
- bill_number
- bill_date
- total_bill_amount

Rules:
- Dates must be YYYY-MM-DD
- Amounts must be numeric only
- If missing, use "NOT_DETECTED"
- Never guess
- Provide confidence score (0–1)

Each field must follow this format:
{{
  "value": "",
  "source_document": "",
  "page_number": 0,
  "extracted_text_snippet": "",
  "confidence_score": 0.0
}}

---------------------------------------------------
STEP 2 – CROSS DOCUMENT ANALYSIS
---------------------------------------------------

Compare:
- patient_name
- hospital_name
- admission_date
- discharge_date
- claimed_amount vs total_bill_amount

Return comparison status:
MATCH | MISMATCH | PARTIAL | NOT_AVAILABLE

Provide consistency_score (0–100).

---------------------------------------------------
STEP 3 – ORGANIZED CLAIM PROFILE
---------------------------------------------------

Organize extracted data into structured sections.

---------------------------------------------------
STEP 4 – CARRIER SUMMARY NARRATIVE
---------------------------------------------------

Generate a short, professional, neutral claim summary (150–250 words).

The summary must:
- Describe policy details
- Describe patient and hospitalization
- Mention diagnosis
- Mention claimed amount and final bill
- Mention if key data matches across documents
- Mention any missing data (if present)
- Be factual and objective
- Not recommend approval/rejection

Tone: Professional insurance documentation style. Clear and concise. No emotional language.

---------------------------------------------------
MANDATORY OUTPUT STRUCTURE
---------------------------------------------------

Return this exact JSON structure:

{{
  "document_discovery": [
    {{
      "file_index": 0,
      "identified_type": "CLAIM_FORM | HOSPITAL_BILL | DISCHARGE_SUMMARY | OTHER",
      "confidence": 0.0,
      "summary": "Brief explanation of identification"
    }}
  ],
  "claim_metadata": {{
    "policy_number": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "policy_id": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "policy_name": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "policy_type": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "carrier_name": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "coverage_start_date": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "coverage_end_date": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "sum_insured": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }}
  }},
  "customer_details": {{
    "customer_name": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "patient_name": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "relationship_to_policyholder": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "gender": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "age": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "mobile_number": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "email_id": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "member_id": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "patient_address": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }}
  }},
  "hospitalization_details": {{
    "hospital_name": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "admission_date": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "discharge_date": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "diagnosis": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "treatment_type": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "treating_doctor": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "room_type": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "bill_number": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "bill_date": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }}
  }},
  "financial_details": {{
    "claimed_amount": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "final_bill_amount": {{ "value": "", "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "tax_deductions": {{ "value": 0.0, "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }},
    "net_payable": {{ "value": 0.0, "source_document": "", "page_number": 0, "extracted_text_snippet": "", "confidence_score": 0.0 }}
  }},
  "analysis_reports": {{
    "claim_form_report": {{
      "extracted_fields_count": 0,
      "missing_fields": [],
      "avg_confidence": 0.0,
      "doc_quality_score": 0.0,
      "logical_integrity": "PASS | FAIL | PARTIAL",
      "red_flags": [],
      "summary": "Brief natural language summary of form audit"
    }},
    "hospital_doc_report": {{
      "hospitalization_summary": "",
      "bill_breakdown": [
        {{ "item": "", "amount": 0.0, "status": "STANDARD | SUSPICIOUS" }}
      ],
      "missing_critical_fields": [],
      "duplicate_charges_detected": false,
      "suspicious_charge_details": [],
      "bill_consistency_score": 0.0,
      "avg_confidence": 0.0,
      "red_flags": []
    }},
    "cross_document_report": {{
      "comparisons": {{
        "patient_name": {{ "claim_form_value": "", "hospital_doc_value": "", "status": "MATCH | MISMATCH | PARTIAL | NOT_AVAILABLE", "score": 0.0 }},
        "hospital_name": {{ "claim_form_value": "", "hospital_doc_value": "", "status": "MATCH | MISMATCH | PARTIAL | NOT_AVAILABLE", "score": 0.0 }},
        "admission_date": {{ "claim_form_value": "", "hospital_doc_value": "", "status": "MATCH | MISMATCH | PARTIAL | NOT_AVAILABLE", "score": 0.0 }},
        "discharge_date": {{ "claim_form_value": "", "hospital_doc_value": "", "status": "MATCH | MISMATCH | PARTIAL | NOT_AVAILABLE", "score": 0.0 }},
        "total_amounts": {{ "claimed_amount": "", "bill_amount": "", "status": "MATCH | MISMATCH | PARTIAL | NOT_AVAILABLE", "score": 0.0 }}
      }},
      "overall_consistency_score": 0.0,
      "risk_indicators": [],
      "final_cross_audit_summary": ""
    }}
  }},
  "extraction_summary": {{
    "total_fields": 30,
    "detected_fields": 0,
    "undetected_fields": [],
    "average_confidence": 0.0,
    "confidence_level": "HIGH | MEDIUM | LOW"
  }},
  "carrier_summary": "Short professional summary text here (150-250 words)"
}}

CONFIDENCE RULES:
- HIGH: > 0.85
- MEDIUM: 0.65 - 0.85
- LOW: < 0.65
"""


class ExtractionAgent:
    def __init__(self, callback_handler=langfuse_handler):
        self.handler = callback_handler
        self.llm = llm
        self.current_key_idx = 0
        self.current_model_idx = 0

    async def _step_visual_extraction(self, base64_image: str) -> Dict[str, Any]:
        """Step 1: Real Local OCR Extraction using EasyOCR."""
        print("INFO: Starting Local OCR Extraction (EasyOCR)...")
        try:
            import easyocr
            import numpy as np
            import base64
            from PIL import Image
            import io
            import cv2

            # Decode image
            image_data = base64.b64decode(base64_image)
            image = Image.open(io.BytesIO(image_data))
            img_np = np.array(image)

            # Perform Detection using the pre-loaded reader or load it
            if not hasattr(self, 'reader'):
                print("INFO: Initializing EasyOCR Reader...")
                self.reader = easyocr.Reader(['en'], gpu=False, verbose=False)
            
            # EasyOCR supports numpy arrays directly
            results = self.reader.readtext(img_np)

            # Sort results top-to-bottom (primary) and left-to-right (secondary)
            results.sort(key=lambda r: (r[0][0][1], r[0][0][0]))
            
            elements = []
            full_text_context = []
            
            for (bbox, text, prob) in results:
                elements.append({
                    "label": "Detected Text",
                    "text": text,
                    "confidence": round(prob, 3)
                })
                full_text_context.append(text)
            
            raw_text_blob = " ".join(full_text_context)
            print(f"INFO: EasyOCR Raw Output: {raw_text_blob[:500]}...")
            print(f"INFO: EasyOCR found {len(elements)} elements.")
            
            return {
                "elements": elements,
                "visual_context": raw_text_blob,
                "detected_language": "en",
                "total_elements": len(elements)
            }
        except Exception as e:
            print(f"ERROR: Local OCR (EasyOCR) failed ({str(e)}). Falling back to simulation.")
            traceback.print_exc()
            return {
                "elements": [
                    {"label": "Error", "text": "OCR Failed to read image"}
                ],
                "visual_context": "OCR Extraction Failed",
                "detected_language": "en",
                "total_elements": 0
            }

    async def _step_cleaning_normalization(self, ocr_data: Dict[str, str]) -> Dict[str, Any]:
        """Step 2: Enterprise-grade structured extraction with cross-document analysis."""
        
        # Structure the input for the LLM based on multiple document inputs
        ocr_blocks = ""
        for doc_type, text in ocr_data.items():
            ocr_blocks += f"\n{doc_type}_OCR:\n{text}\n"

        prompt_text = ENTERPRISE_EXTRACTION_PROMPT.format(ocr_blocks=ocr_blocks)
        
        # Model rotation logic
        last_error = ""
        
        # Try each model in sequence
        for m_idx in range(len(GROQ_MODELS)):
            target_model = GROQ_MODELS[m_idx]
            
            # For each model, try all available keys
            for k_idx in range(len(GROQ_KEYS)):
                attempt_key = GROQ_KEYS[k_idx]
                
                try:
                    # Initialize LLM for this specific key/model combo
                    temp_llm = create_llm(attempt_key, target_model)
                    
                    # Use the handler if available
                    callbacks = [self.handler] if self.handler else []
                    response = temp_llm.invoke(prompt_text, config={"callbacks": callbacks})
                    
                    # If successful, update the main agent state
                    self.llm = temp_llm
                    self.current_key_idx = k_idx
                    self.current_model_idx = m_idx
                    
                    # Extract content
                    if hasattr(response, 'content'):
                        response_text = response.content
                    else:
                        response_text = str(response)
                    
                    return self._extract_json_from_text(response_text)
                    
                except Exception as e:
                    error_msg = str(e).lower()
                    last_error = str(e)
                    
                    if any(x in error_msg for x in ["rate_limit", "limit_reached", "429", "unauthorized", "decommissioned", "400"]):
                        print(f"WARN: Model {target_model} with Key {k_idx + 1} failed ({error_msg}). Searching for fallback...")
                        continue
                    else:
                        print(f"Extraction Step Fatal Error: {e}")
                        traceback.print_exc()
                        return self._create_fallback_data(str(e))
            
            print(f"INFO: All keys exhausted for {target_model}. Rotating to next architectural tier...")

        # FINAL EMERGENCY FALLBACK: Google Gemini
        if GOOGLE_API_KEY:
            print("CRITICAL: All Groq infrastructure exhausted. Activating Final Failover: Google Gemini...")
            try:
                gemini_llm = create_gemini_llm(GOOGLE_API_KEY)
                callbacks = [self.handler] if self.handler else []
                response = gemini_llm.invoke(prompt_text, config={"callbacks": callbacks})
                
                if hasattr(response, 'content'):
                    response_text = response.content
                else:
                    response_text = str(response)
                
                return self._extract_json_from_text(response_text)
            except Exception as e:
                print(f"Gemini Failover Error: {e}")
                last_error = str(e)

        return self._create_fallback_data(f"All AI Providers Exhausted. Last error: {last_error}")

    async def _step_validation_cleaning(self, extracted_json: Dict[str, Any]) -> Dict[str, Any]:
        """Step 3: Final Validation & ensuring all analysis reports exist."""
        try:
            # Ensure analysis_reports exists with all sub-reports
            if "analysis_reports" not in extracted_json:
                extracted_json["analysis_reports"] = {}
            
            reports = extracted_json["analysis_reports"]
            
            # Ensure claim_form_report
            if "claim_form_report" not in reports:
                reports["claim_form_report"] = {
                    "extracted_fields_count": 0,
                    "missing_fields": [],
                    "avg_confidence": 0.0,
                    "doc_quality_score": 0.0,
                    "logical_integrity": "PARTIAL",
                    "red_flags": [],
                    "summary": "Claim form report generated from available data."
                }
            
            # Ensure hospital_doc_report
            if "hospital_doc_report" not in reports:
                reports["hospital_doc_report"] = {
                    "hospitalization_summary": "",
                    "bill_breakdown": [],
                    "missing_critical_fields": [],
                    "duplicate_charges_detected": False,
                    "suspicious_charge_details": [],
                    "bill_consistency_score": 0.0,
                    "avg_confidence": 0.0,
                    "red_flags": []
                }
            
            # Ensure cross_document_report
            if "cross_document_report" not in reports:
                reports["cross_document_report"] = {
                    "comparisons": {
                        "patient_name": {"claim_form_value": "", "hospital_doc_value": "", "status": "NOT_AVAILABLE", "score": 0.0},
                        "hospital_name": {"claim_form_value": "", "hospital_doc_value": "", "status": "NOT_AVAILABLE", "score": 0.0},
                        "admission_date": {"claim_form_value": "", "hospital_doc_value": "", "status": "NOT_AVAILABLE", "score": 0.0},
                        "discharge_date": {"claim_form_value": "", "hospital_doc_value": "", "status": "NOT_AVAILABLE", "score": 0.0},
                        "total_amounts": {"claimed_amount": "", "bill_amount": "", "status": "NOT_AVAILABLE", "score": 0.0}
                    },
                    "overall_consistency_score": 0.0,
                    "risk_indicators": [],
                    "final_cross_audit_summary": "Cross-document analysis pending — insufficient data for comparison."
                }
            
            # Ensure extraction_summary
            if "extraction_summary" not in extracted_json:
                # Count detected fields
                detected = 0
                total = 0
                undetected = []
                confidence_sum = 0
                
                for section_key in ["claim_metadata", "customer_details", "hospitalization_details", "financial_details"]:
                    section = extracted_json.get(section_key, {})
                    if isinstance(section, dict):
                        for key, field in section.items():
                            total += 1
                            if isinstance(field, dict):
                                val = field.get("value", "NOT_DETECTED")
                                conf = field.get("confidence_score", 0)
                                if val and val != "NOT_DETECTED":
                                    detected += 1
                                    confidence_sum += conf
                                else:
                                    undetected.append(key)
                            elif field and field != "NOT_DETECTED":
                                detected += 1
                
                avg_conf = (confidence_sum / detected) if detected > 0 else 0
                level = "HIGH" if avg_conf > 0.85 else ("MEDIUM" if avg_conf > 0.65 else "LOW")
                
                extracted_json["extraction_summary"] = {
                    "total_fields": total,
                    "detected_fields": detected,
                    "undetected_fields": undetected,
                    "average_confidence": round(avg_conf, 3),
                    "confidence_level": level
                }
            
            # Ensure carrier_summary 
            if "carrier_summary" not in extracted_json:
                extracted_json["carrier_summary"] = "Carrier summary could not be generated — awaiting complete document data."
            
            # Ensure document_discovery
            if "document_discovery" not in extracted_json:
                extracted_json["document_discovery"] = []
            
            # Legacy compatibility: also produce sections for older dashboard views
            if "sections" not in extracted_json:
                sections = []
                for key in ["claim_metadata", "customer_details", "hospitalization_details", "financial_details"]:
                    data = extracted_json.get(key, {})
                    if isinstance(data, dict):
                        fields = []
                        for f_key, f_val in data.items():
                            if isinstance(f_val, dict):
                                fields.append({
                                    "field_name": str(f_key).replace('_', ' ').title(),
                                    "field_value": f_val
                                })
                            else:
                                fields.append({
                                    "field_name": str(f_key).replace('_', ' ').title(),
                                    "field_value": str(f_val) if f_val else "NOT_DETECTED"
                                })
                        if fields:
                            sections.append({
                                "section_name": str(key).replace('_', ' ').title(),
                                "fields": fields
                            })
                extracted_json["sections"] = sections
            
            extracted_json.setdefault("document_type", "Enterprise Claim Intelligence Report")
            extracted_json.setdefault("summary", "Full cross-document analysis completed.")
            
            return extracted_json
        except Exception as e:
            print(f"Validation Error: {e}")
            traceback.print_exc()
            return extracted_json

    def _clean_json_string(self, json_str: str) -> str:
        """Sanitize JSON string from LLM before parsing."""
        json_str = re.sub(r"\'(\w+)\'\s*:", r'"\1":', json_str)
        json_str = re.sub(r',\s*([\]}])', r'\1', json_str)
        json_str = json_str.replace('\n', ' ').replace('\r', '')
        return json_str.strip()

    def _extract_json_from_text(self, text: str) -> Dict[str, Any]:
        """Aggressive JSON extraction from potential chatty output."""
        try:
            # 1. Direct block extraction
            json_match = re.search(r'(\{.*\})', text, re.DOTALL)
            if not json_match:
                json_match = re.search(r'```json\s*(\{.*?\})\s*```', text, re.DOTALL)
            
            if json_match:
                json_str = json_match.group(1)
                try:
                    return json.loads(json_str)
                except:
                    cleaned = self._clean_json_string(json_str)
                    return json.loads(cleaned)
            
            return json.loads(text)
            
        except Exception as e:
            print(f"JSON Extraction Failed: {e}")
            try:
                start = text.find('{')
                end = text.rfind('}')
                if start != -1 and end != -1:
                    return json.loads(text[start:end+1])
            except:
                pass
            return self._create_fallback_data(text)

    def _create_fallback_data(self, raw_text: str) -> Dict[str, Any]:
        """Create a valid structure even from failure."""
        return {
            "document_type": "Extraction Parsed as Text",
            "summary": "The model return could not be parsed as strict JSON, but here is the content.",
            "sections": [
                {
                    "section_name": "Raw Model Output",
                    "fields": [
                        {"field_name": "Full Response", "field_value": raw_text}
                    ]
                }
            ],
            "claim_metadata": {},
            "customer_details": {},
            "hospitalization_details": {},
            "financial_details": {},
            "analysis_reports": {
                "claim_form_report": {
                    "extracted_fields_count": 0,
                    "missing_fields": ["ALL"],
                    "avg_confidence": 0.0,
                    "doc_quality_score": 0.0,
                    "logical_integrity": "FAIL",
                    "red_flags": ["LLM response could not be parsed"],
                    "summary": "Extraction failed — raw output preserved."
                },
                "hospital_doc_report": {
                    "hospitalization_summary": "Not available",
                    "bill_breakdown": [],
                    "missing_critical_fields": ["ALL"],
                    "duplicate_charges_detected": False,
                    "suspicious_charge_details": [],
                    "bill_consistency_score": 0.0,
                    "avg_confidence": 0.0,
                    "red_flags": ["Response parsing failure"]
                },
                "cross_document_report": {
                    "comparisons": {},
                    "overall_consistency_score": 0.0,
                    "risk_indicators": ["Data unavailable for cross-verification"],
                    "final_cross_audit_summary": "Cross-document analysis could not be performed."
                }
            },
            "extraction_summary": {
                "total_fields": 0,
                "detected_fields": 0,
                "undetected_fields": [],
                "average_confidence": 0.0,
                "confidence_level": "LOW"
            },
            "carrier_summary": "Carrier summary unavailable — extraction failure.",
            "key_entities": {},
            "signatures_detected": False
        }

    async def process_multi(self, document_map: Dict[str, bytes]) -> Dict[str, Any]:
        """Perform OCR on multiple documents and analyze them together."""
        start_t = time.time()
        workflow_log = []
        ocr_contexts = {}
        
        try:
            # 1. Individual OCR for each document
            for doc_type, img_bytes in document_map.items():
                if not img_bytes: continue
                
                base64_img = base64.b64encode(img_bytes).decode('utf-8')
                raw_results = await self._step_visual_extraction(base64_img)
                ocr_contexts[doc_type] = raw_results.get("visual_context", "")
                workflow_log.append({
                    "step": f"OCR-{doc_type}", 
                    "status": "COMPLETED",
                    "elements_found": raw_results.get("total_elements", 0),
                    "text_length": len(raw_results.get("visual_context", ""))
                })
            
            # 2. Combined Structural Extraction via Enterprise LLM Prompt
            structural_json = await self._step_cleaning_normalization(ocr_contexts)
            workflow_log.append({"step": "LLM Intelligence Extraction", "status": "COMPLETED"})
            
            # 3. Validation & Ensuring all reports exist
            final_data = await self._step_validation_cleaning(structural_json)
            workflow_log.append({"step": "Validation & Cross-Doc Analysis", "status": "COMPLETED"})
            
            latency = int((time.time() - start_t) * 1000)
            
            return {
                "status": "success",
                "data": final_data,
                "raw_ocr_by_doc": ocr_contexts,
                "steps": workflow_log,
                "latency_ms": latency
            }
        except Exception as e:
            traceback.print_exc()
            return {
                "status": "error",
                "error": str(e),
                "steps": workflow_log
            }

agent = ExtractionAgent(langfuse_handler)

@app.post("/process")
async def process_form(file: UploadFile = File(...)):
    print(f"INFO: Received file {file.filename} with content_type: {file.content_type}")
    if not file.content_type.startswith("image/") and "pdf" not in file.content_type.lower():
        raise HTTPException(status_code=400, detail=f"Unsupported file type: {file.content_type}. Only images and PDFs are supported.")
        
    contents = await file.read()
    
    # Handle PDF conversion
    if "pdf" in file.content_type.lower():
        contents = await convert_pdf_to_image(contents)

    result = await agent.process_multi({"CLAIM_FORM": contents})
    
    if result["status"] == "error":
        raise HTTPException(status_code=500, detail=result["error"])
        
    return result

@app.post("/process_multi")
async def process_multi(
    claim_form: Optional[UploadFile] = File(None),
    combined_doc: Optional[UploadFile] = File(None)
):
    doc_map = {}
    
    if claim_form:
        contents = await claim_form.read()
        if "pdf" in claim_form.content_type.lower():
            contents = await convert_pdf_to_image(contents)
        doc_map["CLAIM_FORM"] = contents
        
    if combined_doc:
        contents = await combined_doc.read()
        if "pdf" in combined_doc.content_type.lower():
            contents = await convert_pdf_to_image(contents)
        doc_map["HOSPITAL_DOCUMENT"] = contents

    if not doc_map:
        raise HTTPException(status_code=400, detail="No documents provided.")

    result = await agent.process_multi(doc_map)
    
    if result["status"] == "error":
        raise HTTPException(status_code=500, detail=result["error"])
        
    return result

async def convert_pdf_to_image(contents: bytes) -> bytes:
    print("INFO: Converting PDF to image...")
    try:
        images = convert_from_bytes(contents)
        if not images:
            raise Exception("Failed to convert PDF: No images generated")
        
        img_byte_arr = io.BytesIO()
        images[0].save(img_byte_arr, format='JPEG')
        return img_byte_arr.getvalue()
    except Exception as e:
        print(f"ERROR: PDF Conversion failed: {str(e)}")
        raise e

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
