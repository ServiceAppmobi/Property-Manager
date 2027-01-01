-- Daily cost-floor estimates compared with current Stripe retail prices.
-- Local-currency values are estimates only until carrier fees and SMS segment rules are validated.
CREATE TABLE IF NOT EXISTS portal_twilio_sms_margin_estimates (
    snapshot_id uuid NOT NULL,
    country_code char(2) NOT NULL,
    currency_code char(3) NOT NULL,
    maximum_outbound_cost_per_segment numeric(20,10) NOT NULL,
    minimum_retail_per_segment numeric(20,10) NOT NULL,
    local_currency_code char(3),
    fx_rate numeric(20,10),
    fx_rate_date date,
    minimum_retail_per_segment_local numeric(20,10),
    current_overage_price_local numeric(20,10),
    estimated_gross_margin numeric(6,5),
    bundle_estimates jsonb NOT NULL DEFAULT '[]'::jsonb,
    is_publishable boolean NOT NULL DEFAULT false,
    target_gross_margin numeric(6,5) NOT NULL DEFAULT 0.50000,
    status varchar(64) NOT NULL,
    validation_note text NOT NULL,
    calculated_at timestamptz NOT NULL,
    PRIMARY KEY (snapshot_id, country_code),
    FOREIGN KEY (snapshot_id, country_code)
        REFERENCES portal_twilio_rate_snapshots(snapshot_id, country_code)
        ON DELETE CASCADE,
    CHECK (maximum_outbound_cost_per_segment > 0),
    CHECK (minimum_retail_per_segment >= maximum_outbound_cost_per_segment),
    CHECK (target_gross_margin >= 0.50000 AND target_gross_margin < 0.95000),
    CHECK (bundle_estimates IS NULL OR jsonb_typeof(bundle_estimates) = 'array')
);

CREATE INDEX IF NOT EXISTS ix_portal_twilio_sms_margin_estimates_latest
    ON portal_twilio_sms_margin_estimates(country_code, calculated_at DESC);

GRANT SELECT, INSERT ON portal_twilio_sms_margin_estimates TO portal_app;
