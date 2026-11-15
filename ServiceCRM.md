
1. Automatic Status Synchronization Across All Steps
    Service Estimate →Service Request (ServiceEstimateService.java): 
    DRAFT →sets parent ServiceRequest to PENDING_ESTIMATE
    SENT →sets parent ServiceRequest to WAITING_APPROVAL
    APPROVED →sets parent ServiceRequest to APPROVED
    REJECTED →sets parent ServiceRequest back to PENDING_ESTIMATE
    Service Order →Service Request (ServiceOrderService.java): 
    DIAGNOSED →syncs ServiceRequest to PENDING_ESTIMATE
    IN_PROGRESS →syncs ServiceRequest to IN_PROGRESS
    WAITING_PARTS →syncs ServiceRequest to WAITING_PARTS
    RESOLVED (with qcStatus == PASSED) →syncs ServiceRequest to READY_FOR_DELIVERY
    Parts Requisition & Issue →Service Order & Service Request (ServicePartsRequisitionService.java & ServicepartsrequisitionsForm.tsx): 
    Automatically computes requisition status (REQUESTED →PARTIALLY_ISSUED →ISSUED) from line-item quantityIssued vs quantityRequested.
    When status is REQUESTED or PARTIALLY_ISSUED, sets ServiceOrder and ServiceRequest to WAITING_PARTS.
    When all parts are ISSUED, transitions ServiceOrder and ServiceRequest back to IN_PROGRESS.
    Sales Invoice Post →Service Request (SalesInvoiceService.java): 
    Posting the linked SalesInvoice automatically transitions the parent ServiceRequest.status to DELIVERED.
 
2. One-Click Customer Billing (ServiceOrder / ServiceRequest →SalesInvoice)
    Backend Billing Engine (ServiceOrderService.java, ServiceOrderController.java, ServiceRequestController.java, SalesInvoice.java, SalesInvoiceDetail.java): 
    Added POST /api/v1/crm/service/orders/{id}/generate-bill and POST /api/v1/crm/service/requests/{id}/generate-bill.
    Consolidates Labor & Part lines from the APPROVED (or latest) ServiceEstimate plus any additional spare parts issued on ServicePartsRequisition.
    Automatically resolves/creates a SRV-LABOR (Service / Labor Charge) non-inventory service item for labor lines.
    Applies a 100% Warranty Discount if warrantyCovered is enabled on the ServiceRequest.
    Stores salesInvoiceId and salesInvoiceNo on both ServiceOrder and ServiceRequest to prevent duplicate billing.
    Frontend Action Buttons: 
    Added Generate Customer Bill / View Bill (INV-XXXXX) actions on ServiceordersForm.tsx, ServicerequestsForm.tsx, serviceorders/page.tsx, and servicerequests/page.tsx.
 
3. Car Service / Vehicle Check-In & Workshop Bay Support
    Backend Entities (ServiceRequest.java, ServiceOrder.java, ServiceRequestService.java): 
    Added registrationNumber (License Plate / VIN), odometerReading, nextServiceMileage, fuelLevel, intakeConditionNotes, and warrantyCovered to ServiceRequest (auto-populating plate/serial and active warranty status from RegisteredProduct).
    Added serviceBay (Workshop Bay / Lift) and odometerReading to ServiceOrder.
    Frontend Forms & Tables (ServicerequestsForm.tsx, ServiceordersForm.tsx, servicerequests/page.tsx, serviceorders/page.tsx): 
    Added the Vehicle / Asset Check-In (Car Service & Intake) section in Service Requests and Workshop Bay / Lift + Odometer Reading (km) fields in Service Orders.

