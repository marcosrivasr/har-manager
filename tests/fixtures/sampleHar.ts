export const sampleHar = {
  log: {
    version: "1.2",
    creator: { name: "Chrome", version: "1" },
    entries: [
      {
        startedDateTime: "2024-01-01T00:00:00.000Z",
        time: 120,
        request: {
          method: "GET",
          url: "https://example.com/api/users?id=7",
          headers: [{ name: "accept", value: "application/json" }],
          cookies: [],
          queryString: [{ name: "id", value: "7" }]
        },
        response: {
          status: 200,
          statusText: "OK",
          headers: [{ name: "content-type", value: "application/json" }],
          cookies: [],
          content: {
            mimeType: "application/json",
            text: "{\"ok\":true}",
            size: 11
          },
          bodySize: 11,
          headersSize: 40
        },
        timings: {
          wait: 80,
          receive: 30
        }
      },
      {
        startedDateTime: "2024-01-01T00:00:01.000Z",
        time: 240,
        request: {
          method: "POST",
          url: "https://example.com/auth/login",
          headers: [{ name: "content-type", value: "application/json" }],
          cookies: [{ name: "sid", value: "abc" }],
          queryString: [],
          postData: {
            mimeType: "application/json",
            text: "{\"username\":\"marcos\"}"
          }
        },
        response: {
          status: 401,
          statusText: "Unauthorized",
          headers: [{ name: "content-type", value: "application/json" }],
          cookies: [],
          content: {
            mimeType: "application/json",
            text: "{\"error\":\"bad creds\"}",
            size: 21
          },
          bodySize: 21,
          headersSize: 40
        },
        timings: {
          wait: 150,
          receive: 40
        }
      }
    ]
  }
};
