# REST API Specification - Sales Analytics Dashboard

All API endpoints are prefixed with `/api`. Protected routes require a valid JWT passed in the `Authorization` header as a Bearer token: `Authorization: Bearer <token>`.

---

## Authentication Endpoints

### 1. User Registration
*   **Endpoint**: `POST /auth/register`
*   **Description**: Registers a new user.
*   **Request Body**:
    ```json
    {
      "username": "john_doe",
      "email": "john@example.com",
      "password": "strongpassword123"
    }
    ```
*   **Response (201 Created)**:
    ```json
    {
      "message": "User registered successfully",
      "userId": 1
    }
    ```

### 2. User Login
*   **Endpoint**: `POST /auth/login`
*   **Description**: Authenticates user and returns JWT.
*   **Request Body**:
    ```json
    {
      "username": "john_doe",
      "password": "strongpassword123"
    }
    ```
*   **Response (200 OK)**:
    ```json
    {
      "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
      "user": {
        "id": 1,
        "username": "john_doe",
        "email": "john@example.com"
      }
    }
    ```

### 3. Verify Token / Current User
*   **Endpoint**: `GET /auth/me`
*   **Headers**: `Authorization: Bearer <token>`
*   **Response (200 OK)**:
    ```json
    {
      "id": 1,
      "username": "john_doe",
      "email": "john@example.com"
    }
    ```

---

## Analytics Endpoints (Protected)
*   **Headers**: `Authorization: Bearer <token>`
*   **Common Query Parameters for Filtering**:
    *   `startDate`: Filter by start date (YYYY-MM-DD)
    *   `endDate`: Filter by end date (YYYY-MM-DD)
    *   `region`: Filter by geographical region (e.g., "US", "APAC", "EMEA")
    *   `country`: Filter by country (e.g., "US", "United Kingdom", "Japan")
    *   `cluster`: Filter by cluster
    *   `franchise`: Filter by product franchise (e.g., "Orthopaedics", "Sports Medicine")
    *   `brandFamily`: Filter by brand family

### 1. KPI Metrics
*   **Endpoint**: `GET /analytics/kpis`
*   **Description**: Returns top-level summary metrics (Total Sales, Revenue Growth YoY, Gross Margin, Average Order Value).
*   **Response (200 OK)**:
    ```json
    {
      "totalSales": 1420500.50,
      "previousTotalSales": 1280300.00,
      "revenueGrowthPercent": 10.95,
      "totalCost": 610300.20,
      "grossMargin": 810200.30,
      "grossMarginPercent": 57.04,
      "totalTransactions": 24500,
      "averageOrderValue": 57.98
    }
    ```

### 2. Sales Trend (Time Series)
*   **Endpoint**: `GET /analytics/sales-trend`
*   **Query Parameters**: `groupby` (values: `month`, `quarter`, `year`) + common filters.
*   **Response (200 OK)**:
    ```json
    [
      {
        "period": "2024-M01",
        "sales": 120500.00,
        "margin": 68200.00,
        "growthPercent": 5.2
      },
      {
        "period": "2024-M02",
        "sales": 131200.00,
        "margin": 74100.00,
        "growthPercent": 8.8
      }
    ]
    ```

### 3. Product Analytics - Summary
*   **Endpoint**: `GET /analytics/products/summary`
*   **Description**: Grouped sales and margins by Product Hierarchy dimensions (Franchise, Business Unit, Segment, Brand Family).
*   **Response (200 OK)**:
    ```json
    {
      "byFranchise": [
        { "franchise": "Orthopaedics", "sales": 850000.00, "margin": 490000.00, "sharePercent": 59.8 },
        { "franchise": "Sports Medicine", "sales": 570500.50, "margin": 320200.30, "sharePercent": 40.2 }
      ],
      "byBrandFamily": [
        { "brandFamily": "JOURNEY II", "sales": 320000.00, "margin": 185000.00 },
        { "brandFamily": "REDAPT", "sales": 210000.00, "margin": 120000.00 }
      ]
    }
    ```

### 4. Product Analytics - SKU Performance (Paginated)
*   **Endpoint**: `GET /analytics/products/skus`
*   **Query Parameters**: `page` (default 1), `limit` (default 10), `search` (SKU or description search term), `sortBy` (sales, quantity, margin), `sortOrder` (asc, desc) + common filters.
*   **Response (200 OK)**:
    ```json
    {
      "data": [
        {
          "sku": "E0011908",
          "description": "CUSTOM GEN II INSTRUMENT PROJECT",
          "franchise": "Orthopaedics",
          "brandFamily": "GEN II",
          "unitsSold": 120,
          "salesAmount": 24000.00,
          "marginAmount": 13500.00
        }
      ],
      "pagination": {
        "page": 1,
        "limit": 10,
        "totalCount": 5140,
        "totalPages": 514
      }
    }
    ```

### 5. Geography Analytics
*   **Endpoint**: `GET /analytics/geography`
*   **Description**: Grouped sales metrics by region, cluster, and country.
*   **Response (200 OK)**:
    ```json
    {
      "byRegion": [
        { "region": "US", "sales": 950000.00, "margin": 540000.00, "sharePercent": 66.9 },
        { "region": "LAC", "sales": 250000.00, "margin": 140000.00, "sharePercent": 17.6 }
      ],
      "byCountry": [
        { "country": "US", "sales": 950000.00, "margin": 540000.00 },
        { "country": "Canada", "sales": 150000.00, "margin": 85000.00 }
      ]
    }
    ```

### 6. Filter Metadata Options
*   **Endpoint**: `GET /analytics/filters`
*   **Description**: Fetches unique regions, countries, franchises, and brand families currently loaded in the database to populate frontend filter dropdowns.
*   **Response (200 OK)**:
    ```json
    {
      "regions": ["US", "LAC", "APAC", "EMEA"],
      "countries": ["US", "Canada", "Brazil", "Japan", "United Kingdom"],
      "franchises": ["Orthopaedics", "Sports Medicine", "ENT", "Advanced Wound Management"],
      "brandFamilies": ["JOURNEY II", "REDAPT", "LEGION", "GEN II", "COBLATION"]
    }
    ```

---

## Data Ingestion Endpoints (Protected)

### 1. Upload Dimension Excel Files
*   **Endpoint**: `POST /upload`
*   **Headers**: `Content-Type: multipart/form-data`, `Authorization: Bearer <token>`
*   **Body (Form Data)**:
    *   `fileType`: String (`calendar` | `entity` | `product`)
    *   `file`: Binary file upload
*   **Response (202 Accepted)**:
    ```json
    {
      "message": "File upload accepted. Ingestion processing in background.",
      "jobId": "ingest_1718361000"
    }
    ```

### 2. Check Ingestion In-Progress Status
*   **Endpoint**: `GET /upload/status/:jobId`
*   **Response (200 OK)**:
    ```json
    {
      "jobId": "ingest_1718361000",
      "fileType": "product",
      "status": "processing",
      "recordsParsed": 125000,
      "totalRecords": 514020,
      "percentComplete": 24.3,
      "error": null
    }
    ```
