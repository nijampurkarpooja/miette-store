CREATE TABLE "rate_limits" (
	"window_start" timestamp with time zone NOT NULL,
	"key" text NOT NULL,
	"attempts" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "rate_limits_window_start_key_pk" PRIMARY KEY("window_start","key")
);
