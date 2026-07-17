# Implementation Plan

## Issues to Fix

### 1. DeveloperDrawer.tsx — Show hidden detail fields
- Display `hasTransactionPin`, `verificationNotes`, `singlePayoutLimit`, `dailyPayoutLimit`, `subAccountRefOps`, `subAccountRefVault` from `getAdminDeveloper`

### 2. DeveloperDrawer.tsx — Show developer stats
- Render `developerStats` (customers, apps, activeApiKeys, activeWebhookSubscriptions, inboundCount, inboundVolume, payoutCount, payoutVolume) as summary cards

### 3. DeveloperDrawer.tsx — Add developer customers section
- Add a tab/section showing customers of the selected developer using `getAdminDeveloperCustomers`
- Include search, status filter, KYC review status filter

### 4. DeveloperDrawer.tsx — Add Verify action
- Add a "Verify" button that uses `verifyAdminDeveloper` with approve/reject + reason
- This is the generic verify endpoint (different from approve-kyc/reject-kyc)

### 5. DeveloperDrawer.tsx — Fix KYC document content fetching
- Replace mock document URLs with real API calls using `getAdminDeveloperDocumentContent`
- Create blob URLs from the response for viewing

### 6. DeveloperDrawer.tsx — Add proper error handling for document loading
- Show error state when documents fail to load
- Add retry capability