package com.insureflow.user;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.hamcrest.Matchers.is;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class UserAuthIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void customerRegistrationLoginProfileAndLogoutFlow() throws Exception {
        // 1. Register Rahul Sharma
        String registerBody = """
                {
                  "fullName": "Rahul Sharma",
                  "email": "rahul.sharma@example.com",
                  "phoneNumber": "+919876543210",
                  "password": "RahulPassword123!"
                }
                """;

        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(registerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.user.role", is("CUSTOMER")))
                .andExpect(jsonPath("$.user.email", is("rahul.sharma@example.com")));

        // 2. Login and acquire authenticated session
        String loginBody = """
                {
                  "email": "rahul.sharma@example.com",
                  "password": "RahulPassword123!"
                }
                """;

        MvcResult loginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(loginBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.fullName", is("Rahul Sharma")))
                .andReturn();

        MockHttpSession session = (MockHttpSession) loginResult.getRequest().getSession(false);
        assertNotNull(session);

        // 3. Access /api/users/me using the session
        mockMvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email", is("rahul.sharma@example.com")));

        // 4. Customer must be denied access to admin endpoints
        mockMvc.perform(get("/api/admin/officers").session(session))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("ACCESS_DENIED")));

        // 5. Logout invalidates session
        mockMvc.perform(post("/api/auth/logout").session(session))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/users/me").session(session))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCreatesOfficerAndOfficerLogsIn() throws Exception {
        // 1. Bootstrap Admin logs in
        String adminLogin = """
                {
                  "email": "admin@insureflow.local",
                  "password": "AdminTestPassword123!"
                }
                """;

        MvcResult adminLoginResult = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(adminLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role", is("ADMIN")))
                .andReturn();

        MockHttpSession adminSession = (MockHttpSession) adminLoginResult.getRequest().getSession(false);

        // 2. Admin creates Review Officer Amit Roy
        String createOfficerBody = """
                {
                  "fullName": "Amit Roy",
                  "email": "amit.roy@insureflow.local",
                  "phoneNumber": "+919822223333",
                  "initialPassword": "OfficerInitPass123!",
                  "employeeCode": "OFF101",
                  "department": "Motor Claims",
                  "designation": "Review Officer"
                }
                """;

        mockMvc.perform(post("/api/admin/officers")
                        .session(adminSession)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createOfficerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.employeeCode", is("OFF101")))
                .andExpect(jsonPath("$.mustChangePassword", is(true)));

        // 3. Officer logs in and sees mustChangePassword=true
        String officerLogin = """
                {
                  "email": "amit.roy@insureflow.local",
                  "password": "OfficerInitPass123!"
                }
                """;

        mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(officerLogin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.role", is("REVIEW_OFFICER")))
                .andExpect(jsonPath("$.user.mustChangePassword", is(true)));

        // 4. Internal endpoint without token is rejected
        mockMvc.perform(get("/internal/users/ADM-001"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.errorCode", is("FORBIDDEN_INTERNAL_CALL")));
    }
}
