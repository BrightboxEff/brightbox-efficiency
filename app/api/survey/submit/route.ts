/**
 * app/api/survey/submit/route.ts
 * Stores an energy efficiency survey submission as an inquiry. All tiers
 * are quoted individually — no online payment. The team is emailed the
 * request and the customer gets a confirmation.
 * Public — no Brightbox account required.
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { BRAND } from "@/lib/brand";
import { rateLimit } from "@/lib/rateLimit";
import { SURVEY_TIERS, type SurveyTierKey } from "@/lib/pricing";
import { sendSurveyTierInquiryEmail, sendSurveyTierInquiryConfirmationEmail } from "@/lib/email";
import type { EnergySurveyFormValues } from "@/types/survey";

export async function POST(req: NextRequest) {
  const limited = rateLimit(req, "survey", 5);
  if (limited) return limited;

  const body: EnergySurveyFormValues = await req.json();

  const {
    firstName,
    lastName,
    businessName,
    email,
    annualSpendBracket,
    operationsDescription,
    consumptionIntensity,
    motivations,
    hasUtilityBills,
    equipment,
    largestConsumers,
    urgency,
    termsAccepted,
  } = body;

  if (!firstName || !lastName || !businessName || !email || !email.includes("@")) {
    return NextResponse.json({ error: "Missing required contact details." }, { status: 400 });
  }
  const tier = SURVEY_TIERS[annualSpendBracket as SurveyTierKey];
  if (!tier) {
    return NextResponse.json({ error: "Please select your annual spend bracket." }, { status: 400 });
  }
  const validEquipment = (equipment ?? []).filter((item) => item?.name?.trim().length > 0);
  if (validEquipment.length === 0) {
    return NextResponse.json({ error: "Please list at least one piece of equipment." }, { status: 400 });
  }
  if (!termsAccepted) {
    return NextResponse.json({ error: "You must accept the terms to continue." }, { status: 400 });
  }

  const supabase = createAdminClient();

  const { data: submission, error: insertError } = await supabase
    .from("energy_survey_submissions")
    .insert({
      first_name: firstName,
      last_name: lastName,
      business_name: businessName,
      email,
      annual_spend_bracket: annualSpendBracket,
      operations_description: operationsDescription,
      consumption_intensity: consumptionIntensity,
      motivations,
      has_utility_bills: hasUtilityBills,
      equipment: validEquipment,
      largest_consumers: largestConsumers || null,
      urgency,
      terms_accepted: termsAccepted,
      consultation_hours: 0,
      status: "inquiry",
    })
    .select("id")
    .single();

  if (insertError || !submission) {
    console.error("Failed to create survey submission:", insertError);
    return NextResponse.json({ error: "Could not save your submission." }, { status: 500 });
  }

  await Promise.all([
    sendSurveyTierInquiryEmail({
      to: BRAND.contactEmail,
      submitterEmail: email,
      businessName,
      tierName: tier.name,
    }),
    sendSurveyTierInquiryConfirmationEmail({ to: email, firstName, tierName: tier.name }),
  ]);

  return NextResponse.json({ inquiry: true });
}
