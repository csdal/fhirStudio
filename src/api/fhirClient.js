export const fetchFHIR = async (endpoint, options = {}) => {
    const baseUrl = sessionStorage.getItem('fhirBaseUrl');
    const token = sessionStorage.getItem('fhirToken');
  
    if (!baseUrl) throw new Error("FHIR Base URL is missing from session state.");
  
    // Handle absolute URLs (for FHIR pagination links) vs relative endpoints
    const url = endpoint.startsWith('http') 
      ? endpoint 
      : `${baseUrl.replace(/\/$/, "")}/${endpoint.replace(/^\//, "")}`;
  
    // Strict FHIR R4 Headers
    const headers = {
      'Accept': 'application/fhir+json',
      'Content-Type': 'application/fhir+json',
      ...options.headers,
    };
  
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  
    const response = await fetch(url, { ...options, headers });
  
    // Handle 204 No Content (Standard for some FHIR PUT/DELETE operations)
    if (response.status === 204) return null;
  
    // Standardized FHIR OperationOutcome Error Parsing
    if (!response.ok) {
      let errorMsg = `HTTP ${response.status}: ${response.statusText}`;
      try {
        const errData = await response.json();
        if (errData.resourceType === 'OperationOutcome' && errData.issue?.length > 0) {
          const issue = errData.issue[0];
          errorMsg = issue.diagnostics || issue.details?.text || errorMsg;
        }
      } catch (e) {
        // Fallback if server doesn't return JSON
      }
      throw new Error(errorMsg);
    }
  
    return response.json();
  };