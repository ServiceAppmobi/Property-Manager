-- Immutable daily provider-rate snapshots for pricing calculations.
-- Retail price lists remain owned by Dynamics CRM (new_panstwo -> pricelevel).
CREATE TABLE IF NOT EXISTS portal_twilio_rate_snapshots (
    snapshot_id uuid NOT NULL,
    country_code char(2) NOT NULL,
    country_name text NOT NULL,
    currency_code char(3) NOT NULL,
    fetched_at timestamptz NOT NULL,
    source_url text NOT NULL,
    raw_payload jsonb NOT NULL,
    is_complete boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (snapshot_id, country_code),
    CHECK (country_code = upper(country_code)),
    CHECK (currency_code = upper(currency_code))
);

CREATE INDEX IF NOT EXISTS ix_portal_twilio_rate_snapshots_latest
    ON portal_twilio_rate_snapshots(country_code, fetched_at DESC)
    WHERE is_complete = true;

CREATE TABLE IF NOT EXISTS portal_twilio_message_rates (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    snapshot_id uuid NOT NULL,
    country_code char(2) NOT NULL,
    carrier_name text NOT NULL DEFAULT '',
    mcc varchar(12) NOT NULL DEFAULT '',
    mnc varchar(12) NOT NULL DEFAULT '',
    direction varchar(12) NOT NULL,
    number_type varchar(40) NOT NULL,
    base_price numeric(20,10) NOT NULL,
    current_price numeric(20,10) NOT NULL,
    currency_code char(3) NOT NULL,
    fetched_at timestamptz NOT NULL,
    FOREIGN KEY (snapshot_id, country_code)
        REFERENCES portal_twilio_rate_snapshots(snapshot_id, country_code)
        ON DELETE CASCADE,
    CHECK (direction IN ('outbound','inbound')),
    CHECK (base_price >= 0 AND current_price >= 0),
    CHECK (currency_code = upper(currency_code))
);

CREATE INDEX IF NOT EXISTS ix_portal_twilio_message_rates_lookup
    ON portal_twilio_message_rates(country_code, direction, number_type, fetched_at DESC);

-- Global provider-cost snapshots are not tenant-owned data. Runtime has read/insert only.
GRANT SELECT, INSERT ON portal_twilio_rate_snapshots TO portal_app;
GRANT SELECT, INSERT ON portal_twilio_message_rates TO portal_app;
