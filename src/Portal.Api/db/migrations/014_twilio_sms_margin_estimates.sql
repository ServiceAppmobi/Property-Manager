-- Conservative SMS floor calculations from the latest complete Twilio snapshot.
-- Values remain in Twilio's price_unit currency until FX, carrier passthrough and segment rules are verified.
CREATE TABLE IF NOT EXISTS portal_twilio_sms_margin_estimates (
    snapshot_id uuid NOT NULL,
    country_code char(2) NOT NULL,
    currency_code char(3) NOT NULL,
    maximum_outbound_cost_per_segment numeric(20,10) NOT NULL,
    minimum_retail_per_segment numeric(20,10) NOT NULL,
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
    CHECK (target_gross_margin >= 0.50000 AND target_gross_margin < 0.95000)
);

CREATE INDEX IF NOT EXISTS ix_portal_twilio_sms_margin_estimates_latest
    ON portal_twilio_sms_margin_estimates(country_code, calculated_at DESC);

GRANT SELECT, INSERT ON portal_twilio_sms_margin_estimates TO portal_app;
