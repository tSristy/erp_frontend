DO $$
DECLARE
    v_dn_id      BIGINT := 11;
    v_so_id      BIGINT;
    v_dn_status  TEXT;
    v_bad_inv    INT;
    v_other_dn   INT;
    v_inv_ids    BIGINT[];
BEGIN
    SELECT sales_order_id, status
    INTO v_so_id, v_dn_status
    FROM sal_delivery_notes
    WHERE id = v_dn_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Delivery Note id=% not found.', v_dn_id;
    END IF;

    IF UPPER(COALESCE(v_dn_status, '')) <> 'DRAFT' THEN
        RAISE EXCEPTION 'Delivery Note id=% is %, expected DRAFT. Aborting.', v_dn_id, v_dn_status;
    END IF;

    -- Collect all linked sales invoices (by delivery_note_id or sales_order_id)
    SELECT ARRAY_AGG(id)
    INTO v_inv_ids
    FROM sal_sales_invoices
    WHERE delivery_note_id = v_dn_id
       OR (v_so_id IS NOT NULL AND sales_order_id = v_so_id);

    -- Safety check: ensure every linked invoice is DRAFT
    SELECT COUNT(*)
    INTO v_bad_inv
    FROM sal_sales_invoices
    WHERE id = ANY(COALESCE(v_inv_ids, ARRAY[]::BIGINT[]))
      AND UPPER(COALESCE(status, '')) <> 'DRAFT';

    IF v_bad_inv > 0 THEN
        RAISE EXCEPTION 'Found % non-DRAFT linked Sales Invoice(s). Aborting.', v_bad_inv;
    END IF;

    -- Safety check: ensure no other Delivery Note exists for this Sales Order
    IF v_so_id IS NOT NULL THEN
        SELECT COUNT(*)
        INTO v_other_dn
        FROM sal_delivery_notes
        WHERE sales_order_id = v_so_id
          AND id <> v_dn_id;

        IF v_other_dn > 0 THEN
            RAISE EXCEPTION 'Sales Order id=% has % other Delivery Note(s). Aborting.', v_so_id, v_other_dn;
        END IF;
    END IF;

    -- 1) Delete linked DRAFT Sales Invoice(s) and their children
    IF v_inv_ids IS NOT NULL AND array_length(v_inv_ids, 1) > 0 THEN
        DELETE FROM sal_sales_invoice_detail_discounts
        WHERE sales_invoice_detail_id IN (
            SELECT id FROM sal_sales_invoice_details WHERE sales_invoice_id = ANY(v_inv_ids)
        );

        DELETE FROM sal_sales_invoice_discounts
        WHERE sales_invoice_id = ANY(v_inv_ids);

        DELETE FROM sal_sales_invoice_details
        WHERE sales_invoice_id = ANY(v_inv_ids);

        DELETE FROM sal_sales_invoices
        WHERE id = ANY(v_inv_ids);

        RAISE NOTICE 'Deleted Sales Invoice ID(s): %', v_inv_ids;
    END IF;

    -- 2) Delete DRAFT Delivery Note #11 and its children
    DELETE FROM sal_delivery_note_detail_serials
    WHERE detail_id IN (
        SELECT id FROM sal_delivery_note_details WHERE delivery_note_id = v_dn_id
    );

    DELETE FROM sal_delivery_note_details
    WHERE delivery_note_id = v_dn_id;

    DELETE FROM sal_delivery_notes
    WHERE id = v_dn_id;

    RAISE NOTICE 'Deleted Delivery Note ID: %', v_dn_id;

    -- 3) Delete linked Sales Order and its children
    IF v_so_id IS NOT NULL THEN
        DELETE FROM sal_sales_order_detail_discounts
        WHERE sales_order_detail_id IN (
            SELECT id FROM sal_sales_order_details WHERE sales_order_id = v_so_id
        );

        DELETE FROM sal_sales_order_discounts
        WHERE sales_order_id = v_so_id;

        DELETE FROM sal_sales_order_details
        WHERE sales_order_id = v_so_id;

        DELETE FROM sal_sales_orders
        WHERE id = v_so_id;

        RAISE NOTICE 'Deleted Sales Order ID: %', v_so_id;
    END IF;
END $$;