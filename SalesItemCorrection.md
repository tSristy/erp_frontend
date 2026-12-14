-- 1. Product 14 details & selling price
SELECT p.id, p.sku, p.name, pp.price_type, pp.price, pp.is_vat_inclusive
FROM products p
LEFT JOIN product_prices pp ON pp.product_id = p.id
WHERE p.id IN (11, 14);

-- 2. Sales Order #3 header & details
SELECT so.id, so.order_no, so.status, so.sub_total, so.discount_total, so.vat_total, so.total_amount,
       sod.id AS sod_id, sod.product_id, sod.quantity, sod.shipped_quantity, sod.invoiced_quantity,
       sod.unit_price, sod.vat_rate, sod.is_vat_inclusive, sod.vat_total AS line_vat, sod.line_total
FROM sal_sales_orders so
JOIN sal_sales_order_details sod ON sod.sales_order_id = so.id
WHERE so.id = 3;

-- 3. Sales Invoice INV-00006 header & details
SELECT si.id, si.invoice_no, si.status, si.sales_order_id, si.delivery_note_id,
       si.sub_total, si.discount_total, si.vat_total, si.total_amount, si.paid_amount,
       sid.id AS sid_id, sid.sales_order_detail_id, sid.delivery_note_detail_id,
       sid.product_id, sid.quantity, sid.unit_price, sid.vat_rate, sid.is_vat_inclusive,
       sid.vat_total AS line_vat, sid.line_total
FROM sal_sales_invoices si
JOIN sal_sales_invoice_details sid ON sid.sales_invoice_id = si.id
WHERE si.invoice_no = 'INV-00006';

-- 4. Journal Entries for INV-00006 and DN-00003
SELECT je.id AS je_id, je.journal_no, je.posting_date, je.reference_type, je.reference_id,
       je.status, je.total_debit, je.total_credit,
       jel.id AS line_id, a.code AS acc_code, a.name AS acc_name,
       jel.debit, jel.credit, jel.business_partner_id, jel.branch_id
FROM fin_journal_entries je
JOIN fin_journal_entry_lines jel ON jel.journal_entry_id = je.id
JOIN fin_accounts a ON a.id = jel.account_id
WHERE (je.reference_type = 'SALES_INVOICE' AND je.reference_id = (SELECT id FROM sal_sales_invoices WHERE invoice_no = 'INV-00006'))
   OR (je.reference_type = 'DELIVERY_NOTE' AND je.reference_id = 3)
ORDER BY je.id, jel.id;

-- 5. Payment Receipt(s) linked to INV-00006
SELECT pr.id AS receipt_id, pr.receipt_no, pr.status, pr.total_amount,
       pr.total_settled_amount, pr.utilized_amount,
       prd.id AS prd_id, prd.allocated_amount, prd.vds_amount, prd.tds_amount
FROM fin_payment_receipts pr
JOIN fin_payment_receipt_details prd ON prd.receipt_id = pr.id
WHERE prd.sales_invoice_id = (SELECT id FROM sal_sales_invoices WHERE invoice_no = 'INV-00006');

-- 6. Verify Inventory Ledger for DN-00003 (should already be product_id = 14)
SELECT id, transaction_date, transaction_type, document_type, document_id,
       product_id, warehouse_id, location_id, qty_in, qty_out, unit_cost, total_cost
FROM inv_inventory_ledger
WHERE document_type = 'DELIVERY_NOTE' AND document_id = 3;


-------------------

ROLLBACK; -- safe cleanup if previous failed transaction is still open
BEGIN;

DO $$
DECLARE
    -- =====================================================================
    -- CONFIGURE THESE TWO VALUES BEFORE RUNNING:
    -- =====================================================================
    v_new_unit_price            NUMERIC(18,2) := 20266; -- <-- CHANGE to product 14 selling price!
    v_customer_paid_new_amount  BOOLEAN       := FALSE;    -- TRUE = update Payment Receipt too; FALSE = leave receipt as-is
    -- =====================================================================

    v_order_id                  BIGINT := 3;
    v_old_product_id            BIGINT := 11;
    v_new_product_id            BIGINT := 14;
    v_dn_detail_id              BIGINT := 13;

    v_new_product_name          TEXT;
    v_sod_id                    BIGINT;
    v_sod_qty                   NUMERIC(18,6);
    v_sod_disc                  NUMERIC(18,2);
    v_sod_vat_rate              NUMERIC(18,2);
    v_sod_vat_incl              BOOLEAN;
    v_sod_gross                 NUMERIC(18,2);
    v_sod_vat                   NUMERIC(18,2);
    v_sod_line_total            NUMERIC(18,2);

    v_inv_id                    BIGINT;
    v_inv_wh_id                 BIGINT;
    v_inv_old_total             NUMERIC(18,2);
    v_inv_paid_amount           NUMERIC(18,2);
    v_inv_disc_total            NUMERIC(18,2);
    v_sid_id                    BIGINT;
    v_sid_qty                   NUMERIC(18,6);
    v_sid_disc                  NUMERIC(18,2);
    v_sid_vat_rate              NUMERIC(18,2);
    v_sid_vat_incl              BOOLEAN;
    v_sid_gross                 NUMERIC(18,2);
    v_sid_vat                   NUMERIC(18,2);
    v_sid_line_total            NUMERIC(18,2);

    v_new_inv_sub_total         NUMERIC(18,2);
    v_new_inv_vat_total         NUMERIC(18,2);
    v_new_inv_total             NUMERIC(18,2);
    v_inv_diff                  NUMERIC(18,2);

    v_sales_rev_acc_id          BIGINT;
    v_vat_payable_acc_id        BIGINT;
    v_inv_je_id                 BIGINT;
    v_je_debit                  NUMERIC(18,2);
    v_je_credit                 NUMERIC(18,2);

    v_receipt_id                BIGINT;
    v_prd_id                    BIGINT;
    v_pr_je_id                  BIGINT := -1;
    v_pr_je_debit               NUMERIC(18,2);
    v_pr_je_credit              NUMERIC(18,2);
BEGIN
    SELECT name INTO v_new_product_name FROM products WHERE id = v_new_product_id;
    IF v_new_product_name IS NULL THEN
        RAISE EXCEPTION 'Product ID % not found', v_new_product_id;
    END IF;

    -- ---------------------------------------------------------------------
    -- 1. UPDATE SALES ORDER #3 DETAIL & HEADER TOTALS
    -- ---------------------------------------------------------------------
    SELECT id, quantity, COALESCE(discount_total, 0), COALESCE(vat_rate, 0), COALESCE(is_vat_inclusive, FALSE)
    INTO STRICT v_sod_id, v_sod_qty, v_sod_disc, v_sod_vat_rate, v_sod_vat_incl
    FROM sal_sales_order_details
    WHERE sales_order_id = v_order_id
      AND product_id = v_old_product_id;

    v_sod_gross := GREATEST(0, ROUND(v_sod_qty * v_new_unit_price - v_sod_disc, 2));
    IF v_sod_vat_rate = 0 OR v_sod_gross = 0 THEN
        v_sod_vat := 0;
        v_sod_line_total := v_sod_gross;
    ELSIF v_sod_vat_incl THEN
        v_sod_vat := ROUND(v_sod_gross * (v_sod_vat_rate / (100.0 + v_sod_vat_rate)), 2);
        v_sod_line_total := v_sod_gross;
    ELSE
        v_sod_vat := ROUND(v_sod_gross * (v_sod_vat_rate / 100.0), 2);
        v_sod_line_total := v_sod_gross + v_sod_vat;
    END IF;

    UPDATE sal_sales_order_details
    SET product_id = v_new_product_id,
        variant_id = NULL,
        unit_price = v_new_unit_price,
        vat_total  = v_sod_vat,
        line_total = v_sod_line_total,
        updated_at = NOW()
    WHERE id = v_sod_id;

    UPDATE sal_sales_orders so
    SET sub_total    = agg.sub_total,
        vat_total    = agg.vat_total,
        total_amount = agg.sub_total - COALESCE(so.discount_total, 0) + agg.vat_total,
        updated_at   = NOW()
    FROM (
        SELECT sales_order_id,
               ROUND(SUM(COALESCE(line_total, 0) - COALESCE(vat_total, 0)), 2) AS sub_total,
               ROUND(SUM(COALESCE(vat_total, 0)), 2) AS vat_total
        FROM sal_sales_order_details
        WHERE sales_order_id = v_order_id
        GROUP BY sales_order_id
    ) agg
    WHERE so.id = agg.sales_order_id;

    -- Ensure DN-00003 detail points to the updated SalesOrderDetail
    UPDATE sal_delivery_note_details
    SET sales_order_detail_id = v_sod_id,
        updated_at = NOW()
    WHERE id = v_dn_detail_id
      AND product_id = v_new_product_id;

    -- ---------------------------------------------------------------------
    -- 2. UPDATE SALES INVOICE INV-00006 DETAIL & HEADER TOTALS
    -- ---------------------------------------------------------------------
    SELECT id, warehouse_id, COALESCE(total_amount, 0), COALESCE(paid_amount, 0), COALESCE(discount_total, 0)
    INTO STRICT v_inv_id, v_inv_wh_id, v_inv_old_total, v_inv_paid_amount, v_inv_disc_total
    FROM sal_sales_invoices
    WHERE invoice_no = 'INV-00006';

    SELECT id, quantity, COALESCE(discount_total, 0), COALESCE(vat_rate, 0), COALESCE(is_vat_inclusive, FALSE)
    INTO STRICT v_sid_id, v_sid_qty, v_sid_disc, v_sid_vat_rate, v_sid_vat_incl
    FROM sal_sales_invoice_details
    WHERE sales_invoice_id = v_inv_id
      AND (delivery_note_detail_id = v_dn_detail_id OR product_id = v_old_product_id);

    v_sid_gross := GREATEST(0, ROUND(v_sid_qty * v_new_unit_price - v_sid_disc, 2));
    IF v_sid_vat_rate = 0 OR v_sid_gross = 0 THEN
        v_sid_vat := 0;
        v_sid_line_total := v_sid_gross;
    ELSIF v_sid_vat_incl THEN
        v_sid_vat := ROUND(v_sid_gross * (v_sid_vat_rate / (100.0 + v_sid_vat_rate)), 2);
        v_sid_line_total := v_sid_gross;
    ELSE
        v_sid_vat := ROUND(v_sid_gross * (v_sid_vat_rate / 100.0), 2);
        v_sid_line_total := v_sid_gross + v_sid_vat;
    END IF;

    UPDATE sal_sales_invoice_details
    SET product_id              = v_new_product_id,
        variant_id              = NULL,
        sales_order_detail_id   = v_sod_id,
        delivery_note_detail_id = v_dn_detail_id,
        description             = CASE WHEN description IS NOT NULL THEN v_new_product_name ELSE description END,
        unit_price              = v_new_unit_price,
        vat_total               = v_sid_vat,
        line_total              = v_sid_line_total,
        updated_at              = NOW()
    WHERE id = v_sid_id;

    SELECT ROUND(SUM(COALESCE(line_total, 0) - COALESCE(vat_total, 0)), 2),
           ROUND(SUM(COALESCE(vat_total, 0)), 2)
    INTO v_new_inv_sub_total, v_new_inv_vat_total
    FROM sal_sales_invoice_details
    WHERE sales_invoice_id = v_inv_id;

    v_new_inv_total := v_new_inv_sub_total - v_inv_disc_total + v_new_inv_vat_total;
    v_inv_diff      := v_new_inv_total - v_inv_old_total;

    UPDATE sal_sales_invoices
    SET sub_total    = v_new_inv_sub_total,
        vat_total    = v_new_inv_vat_total,
        total_amount = v_new_inv_total,
        paid_amount  = CASE
                           WHEN v_customer_paid_new_amount THEN v_inv_paid_amount + v_inv_diff
                           ELSE paid_amount
                       END,
        status       = CASE
                           WHEN (CASE WHEN v_customer_paid_new_amount THEN v_inv_paid_amount + v_inv_diff ELSE v_inv_paid_amount END) >= v_new_inv_total
                               THEN 'PAID'
                           ELSE 'POSTED'
                       END,
        updated_at   = NOW()
    WHERE id = v_inv_id;

    -- ---------------------------------------------------------------------
    -- 3. IF INVOICE AMOUNT CHANGED: UPDATE SALES_INVOICE JOURNAL
    -- ---------------------------------------------------------------------
    IF v_inv_diff <> 0 THEN
        SELECT sales_revenue_account_id, vat_payable_account_id
        INTO v_sales_rev_acc_id, v_vat_payable_acc_id
        FROM warehouses
        WHERE id = v_inv_wh_id;

        IF v_vat_payable_acc_id IS NULL THEN
            SELECT id INTO v_vat_payable_acc_id
            FROM fin_accounts
            WHERE code = '2030'
            LIMIT 1;
        END IF;

        SELECT id INTO STRICT v_inv_je_id
        FROM fin_journal_entries
        WHERE reference_type = 'SALES_INVOICE'
          AND reference_id   = v_inv_id
          AND status         = 'POSTED';

        -- Update Accounts Receivable (Debit)
        UPDATE fin_journal_entry_lines
        SET debit      = v_new_inv_total,
            updated_at = NOW()
        WHERE journal_entry_id = v_inv_je_id
          AND debit > 0
          AND business_partner_id IS NOT NULL;

        -- Update Sales Revenue (Credit)
        UPDATE fin_journal_entry_lines
        SET credit     = v_new_inv_sub_total,
            updated_at = NOW()
        WHERE journal_entry_id = v_inv_je_id
          AND credit > 0
          AND account_id = v_sales_rev_acc_id;

        -- Update VAT Payable (Credit) if VAT line exists
        IF v_vat_payable_acc_id IS NOT NULL AND v_new_inv_vat_total > 0 THEN
            UPDATE fin_journal_entry_lines
            SET credit     = v_new_inv_vat_total,
                updated_at = NOW()
            WHERE journal_entry_id = v_inv_je_id
              AND credit > 0
              AND account_id = v_vat_payable_acc_id;
        END IF;

        SELECT SUM(COALESCE(debit, 0)), SUM(COALESCE(credit, 0))
        INTO v_je_debit, v_je_credit
        FROM fin_journal_entry_lines
        WHERE journal_entry_id = v_inv_je_id;

        IF v_je_debit <> v_je_credit THEN
            RAISE EXCEPTION 'SALES_INVOICE journal % unbalanced after update: Debit=%, Credit=%',
                v_inv_je_id, v_je_debit, v_je_credit;
        END IF;

        UPDATE fin_journal_entries
        SET total_debit  = v_je_debit,
            total_credit = v_je_credit,
            updated_at   = NOW()
        WHERE id = v_inv_je_id;

        -- -----------------------------------------------------------------
        -- 4. OPTIONAL: UPDATE PAYMENT RECEIPT & ITS JOURNAL (IF PAID NEW AMT)
        -- -----------------------------------------------------------------
        IF v_customer_paid_new_amount THEN
            SELECT prd.id, prd.receipt_id
            INTO STRICT v_prd_id, v_receipt_id
            FROM fin_payment_receipt_details prd
            WHERE prd.sales_invoice_id = v_inv_id;

            UPDATE fin_payment_receipt_details
            SET allocated_amount = COALESCE(allocated_amount, 0) + v_inv_diff,
                updated_at       = NOW()
            WHERE id = v_prd_id;

            UPDATE fin_payment_receipts
            SET total_amount         = COALESCE(total_amount, 0) + v_inv_diff,
                total_settled_amount = COALESCE(total_settled_amount, 0) + v_inv_diff,
                utilized_amount      = COALESCE(utilized_amount, 0) + v_inv_diff,
                updated_at           = NOW()
            WHERE id = v_receipt_id;

            SELECT id INTO STRICT v_pr_je_id
            FROM fin_journal_entries
            WHERE reference_type = 'PAYMENT_RECEIPT'
              AND reference_id   = v_receipt_id
              AND status         = 'POSTED';

            -- Bank / Cash (Debit) & AR (Credit)
            UPDATE fin_journal_entry_lines
            SET debit      = debit + v_inv_diff,
                updated_at = NOW()
            WHERE journal_entry_id = v_pr_je_id
              AND debit > 0;

            UPDATE fin_journal_entry_lines
            SET credit     = credit + v_inv_diff,
                updated_at = NOW()
            WHERE journal_entry_id = v_pr_je_id
              AND credit > 0;

            SELECT SUM(COALESCE(debit, 0)), SUM(COALESCE(credit, 0))
            INTO v_pr_je_debit, v_pr_je_credit
            FROM fin_journal_entry_lines
            WHERE journal_entry_id = v_pr_je_id;

            IF v_pr_je_debit <> v_pr_je_credit THEN
                RAISE EXCEPTION 'PAYMENT_RECEIPT journal % unbalanced after update: Debit=%, Credit=%',
                    v_pr_je_id, v_pr_je_debit, v_pr_je_credit;
            END IF;

            UPDATE fin_journal_entries
            SET total_debit  = v_pr_je_debit,
                total_credit = v_pr_je_credit,
                updated_at   = NOW()
            WHERE id = v_pr_je_id;
        END IF;

        -- -----------------------------------------------------------------
        -- 5. RE-SYNC GL (fin_account_balances) & SUB-LEDGER (fin_dimension_balances)
        -- -----------------------------------------------------------------
        UPDATE fin_account_balances ab
        SET period_debit   = calc.sum_debit,
            period_credit  = calc.sum_credit,
            closing_debit  = COALESCE(ab.opening_debit, 0) + calc.sum_debit,
            closing_credit = COALESCE(ab.opening_credit, 0) + calc.sum_credit,
            updated_at     = NOW()
        FROM (
            SELECT ab2.id AS ab_id,
                   COALESCE(SUM(CASE WHEN je.id IS NOT NULL THEN jel.debit ELSE 0 END), 0)  AS sum_debit,
                   COALESCE(SUM(CASE WHEN je.id IS NOT NULL THEN jel.credit ELSE 0 END), 0) AS sum_credit
            FROM fin_account_balances ab2
            JOIN fin_fiscal_periods fp ON fp.id = ab2.fiscal_period_id
            LEFT JOIN fin_journal_entry_lines jel
                   ON jel.account_id = ab2.account_id
                  AND jel.branch_id IS NOT DISTINCT FROM ab2.branch_id
            LEFT JOIN fin_journal_entries je
                   ON je.id = jel.journal_entry_id
                  AND je.status IN ('POSTED', 'REVERSED')
                  AND je.posting_date BETWEEN fp.start_date AND fp.end_date
                  AND COALESCE(je.company_id, ab2.company_id) = ab2.company_id
            WHERE ab2.account_id IN (
                SELECT DISTINCT account_id
                FROM fin_journal_entry_lines
                WHERE journal_entry_id IN (v_inv_je_id, v_pr_je_id)
            )
            GROUP BY ab2.id
        ) calc
        WHERE ab.id = calc.ab_id;

        UPDATE fin_dimension_balances db
        SET period_debit    = calc.sum_debit,
            period_credit   = calc.sum_credit,
            closing_balance = COALESCE(db.opening_balance, 0) + calc.sum_debit - calc.sum_credit,
            updated_at      = NOW()
        FROM (
            SELECT db2.id AS db_id,
                   COALESCE(SUM(CASE WHEN je.id IS NOT NULL AND bp.id IS NOT NULL THEN jel.debit ELSE 0 END), 0)  AS sum_debit,
                   COALESCE(SUM(CASE WHEN je.id IS NOT NULL AND bp.id IS NOT NULL THEN jel.credit ELSE 0 END), 0) AS sum_credit
            FROM fin_dimension_balances db2
            JOIN fin_fiscal_periods fp ON fp.id = db2.fiscal_period_id
            LEFT JOIN fin_journal_entry_lines jel
                   ON jel.account_id = db2.account_id
                  AND jel.business_partner_id IS NOT NULL
            LEFT JOIN business_partners bp
                   ON bp.id = jel.business_partner_id
                  AND bp.code = db2.dimension_code
            LEFT JOIN fin_journal_entries je
                   ON je.id = jel.journal_entry_id
                  AND je.status IN ('POSTED', 'REVERSED')
                  AND je.posting_date BETWEEN fp.start_date AND fp.end_date
                  AND COALESCE(je.company_id, db2.company_id) = db2.company_id
            WHERE db2.dimension_type = 'BUSINESS_PARTNER'
              AND db2.account_id IN (
                  SELECT DISTINCT account_id
                  FROM fin_journal_entry_lines
                  WHERE journal_entry_id IN (v_inv_je_id, v_pr_je_id)
                    AND business_partner_id IS NOT NULL
              )
            GROUP BY db2.id
        ) calc
        WHERE db.id = calc.db_id;
    END IF;

    RAISE NOTICE 'Done! SO#3 detail=% -> product 14, INV-00006 detail=% -> product 14, oldTotal=%, newTotal=%, diff=%',
        v_sod_id, v_sid_id, v_inv_old_total, v_new_inv_total, v_inv_diff;
END $$;

COMMIT;


---------

-- 1. Profitability check for products 11 & 14
SELECT p.id, p.name, si.invoice_no, si.status, sid.quantity, sid.unit_price,
       sid.line_total, dnd.product_id AS dn_product_id, dnd.unit_cost,
       ROUND(sid.quantity * dnd.unit_cost, 2) AS total_cogs,
       ROUND((sid.line_total - COALESCE(sid.vat_total, 0)) - (sid.quantity * dnd.unit_cost), 2) AS gross_profit
FROM sal_sales_invoice_details sid
JOIN sal_sales_invoices si ON si.id = sid.sales_invoice_id
JOIN products p ON p.id = sid.product_id
LEFT JOIN sal_delivery_note_details dnd ON dnd.id = sid.delivery_note_detail_id
WHERE sid.product_id IN (11, 14)
ORDER BY p.id, si.invoice_no;

-- 2. Verify Trial Balance / Journal balance (should return 0 rows)
SELECT je.id, je.journal_no, je.total_debit, je.total_credit,
       SUM(jel.debit) AS line_debit, SUM(jel.credit) AS line_credit
FROM fin_journal_entries je
JOIN fin_journal_entry_lines jel ON jel.journal_entry_id = je.id
GROUP BY je.id, je.journal_no, je.total_debit, je.total_credit
HAVING SUM(jel.debit) <> SUM(jel.credit)
    OR je.total_debit <> SUM(jel.debit)
    OR je.total_credit <> SUM(jel.credit);