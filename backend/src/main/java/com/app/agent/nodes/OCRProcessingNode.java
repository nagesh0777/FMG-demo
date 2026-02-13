package com.app.agent.nodes;

import com.app.agent.AgentContext;
import com.app.agent.AgentNode;
import com.app.entity.Form;
import com.app.repository.FormRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.*;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.util.Map;
import java.nio.file.Files;
import java.nio.file.Paths;

@Component
public class OCRProcessingNode implements AgentNode {

    @Value("${app.ocr.engine-url}")
    private String ocrEngineUrl;

    @Autowired
    private FormRepository formRepository;

    private final RestTemplate restTemplate = new RestTemplate();
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Override
    public AgentContext execute(AgentContext context) throws Exception {
        Form form = context.getForm();
        System.out.println("Processing OCR for form: " + form.getId()
                + (form.getParentId() != null ? " (Linked to parent " + form.getParentId() + ")" : ""));

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.MULTIPART_FORM_DATA);

        MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
        String endpoint = "/process";

        if (form.getParentId() != null) {
            endpoint = "/process_multi";
            // Get parent form
            Form parentForm = formRepository.findById(form.getParentId()).orElse(null);
            if (parentForm != null) {
                byte[] parentBytes = Files.readAllBytes(Paths.get(parentForm.getFilePath()));
                body.add("claim_form", new ByteArrayResource(parentBytes) {
                    @Override
                    public String getFilename() {
                        return parentForm.getFileName();
                    }
                });
            }
            body.add("combined_doc", new ByteArrayResource(context.getFileContent()) {
                @Override
                public String getFilename() {
                    return form.getFileName();
                }
            });
        } else {
            body.add("file", new ByteArrayResource(context.getFileContent()) {
                @Override
                public String getFilename() {
                    return form.getFileName();
                }
            });
        }

        HttpEntity<MultiValueMap<String, Object>> requestEntity = new HttpEntity<>(body, headers);

        try {
            ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                    ocrEngineUrl + endpoint,
                    HttpMethod.POST,
                    requestEntity,
                    new ParameterizedTypeReference<Map<String, Object>>() {
                    });

            if (response.getStatusCode() == HttpStatus.OK && response.getBody() != null) {
                Map<String, Object> result = response.getBody();

                if (result.containsKey("data")) {
                    Object data = result.get("data");
                    String structuredJson = objectMapper.writeValueAsString(data);
                    context.setStructuredJson(structuredJson);

                    // Extract confidence if available in summary
                    JsonNode dataNode = objectMapper.valueToTree(data);
                    if (dataNode.has("extraction_summary")
                            && dataNode.get("extraction_summary").has("average_confidence")) {
                        context.setConfidenceScore(
                                dataNode.get("extraction_summary").get("average_confidence").asDouble());
                    }
                }

                if (result.containsKey("raw_ocr_by_doc")) {
                    context.setRawText(objectMapper.writeValueAsString(result.get("raw_ocr_by_doc")));
                } else if (result.containsKey("raw_text")) {
                    context.setRawText((String) result.get("raw_text"));
                }
            }
        } catch (Exception e) {
            System.err.println("OCR Engine Error: " + e.getMessage());
            e.printStackTrace();
            throw e;
        }

        return context;
    }

    @Override
    public String getName() {
        return "OCR_PROCESSING_NODE";
    }
}
