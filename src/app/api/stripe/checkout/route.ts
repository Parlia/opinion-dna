import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/client";
import { findProduct } from "@/lib/stripe/products";

export async function GET(request: NextRequest) {
  const productId = request.nextUrl.searchParams.get("product") || "personal";
  const inviteId = request.nextUrl.searchParams.get("inviteId") || "";
  const relationshipType = request.nextUrl.searchParams.get("relationshipType") || "";
  const product = findProduct(productId);

  if (!product || !product.priceId) {
    return NextResponse.json({ error: "Invalid product" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(
      new URL(`/login?next=/api/stripe/checkout?product=${productId}`, request.url)
    );
  }

  // Already unlocked: an old tab, the back button or an old email link must
  // not take a second payment for the same thing.
  if (product.type === "personal") {
    const { data: owned } = await supabase
      .from("purchases")
      .select("id")
      .eq("user_id", user.id)
      .eq("type", "personal")
      .eq("status", "completed")
      .limit(1);
    if (owned && owned.length > 0) {
      return NextResponse.redirect(new URL("/scores", request.url));
    }
  }

  // Get or create Stripe customer
  const { data: profile } = await supabase
    .from("profiles")
    .select("stripe_customer_id")
    .eq("id", user.id)
    .single();

  let customerId = profile?.stripe_customer_id;

  if (!customerId) {
    const customer = await getStripe().customers.create({
      email: user.email,
      metadata: { supabase_user_id: user.id },
    });
    customerId = customer.id;

    // Write stripe_customer_id with the admin client: migration 019 revokes
    // blanket UPDATE on profiles from `authenticated` and only re-grants
    // (full_name, preferred_name), so this privileged column must be written
    // server-side via the service role.
    await createAdminClient()
      .from("profiles")
      .update({ stripe_customer_id: customerId })
      .eq("id", user.id);
  }

  const session = await getStripe().checkout.sessions.create({
    customer: customerId,
    line_items: [{ price: product.priceId, quantity: 1 }],
    mode: "payment",
    allow_promotion_codes: true,
    success_url: inviteId
      ? `${request.nextUrl.origin}/compare?purchase=success&session_id={CHECKOUT_SESSION_ID}&inviteId=${inviteId}&type=${relationshipType}`
      : `${request.nextUrl.origin}/dashboard?purchase=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: inviteId
      ? `${request.nextUrl.origin}/compare?purchase=cancelled`
      : `${request.nextUrl.origin}/${product.type === "personal" ? "scores" : "dashboard"}?purchase=cancelled`,
    metadata: {
      user_id: user.id,
      product_type: product.type,
      ...(inviteId && { invite_id: inviteId }),
      ...(relationshipType && { relationship_type: relationshipType }),
    },
  });

  return NextResponse.redirect(session.url!);
}
