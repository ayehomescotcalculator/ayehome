import { useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Mail, Send, Loader2 } from "lucide-react";

const Contact = () => {
  const { toast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      toast({ title: "Missing info", description: "Please fill in name, email, and message.", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.functions.invoke("send-contact-email", { body: form });
      if (error) throw error;
      setSent(true);
      toast({ title: "Message sent", description: "We'll get back to you within 1–2 business days." });
      setForm({ name: "", email: "", subject: "", message: "" });
    } catch (err) {
      toast({
        title: "Could not send",
        description: "Please email us directly at therewatchapp@gmail.com.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SiteLayout
      title="Contact AyeHome – Get in touch"
      description="Contact the AyeHome team. Questions about the calculator, a broken link, or feedback on a guide — we read every message."
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <h1 className="font-heading text-4xl font-bold text-foreground mb-4">Contact us</h1>
        <p className="text-foreground text-lg leading-relaxed mb-8">
          Spotted a bug, found an out-of-date LBTT figure, want to suggest a guide topic, or just have
          a question about how the calculator works? Drop us a line and we'll get back to you within
          1–2 business days.
        </p>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <Card className="md:col-span-1">
            <CardContent className="p-6">
              <Mail className="h-6 w-6 text-primary mb-3" />
              <h3 className="font-heading font-semibold text-foreground mb-1">Email us directly</h3>
              <a
                href="mailto:therewatchapp@gmail.com"
                className="text-primary hover:underline text-sm break-all"
              >
                therewatchapp@gmail.com
              </a>
              <p className="text-sm text-foreground/70 mt-3">
                Or use the form — it lands in the same inbox.
              </p>
            </CardContent>
          </Card>

          <Card className="md:col-span-2">
            <CardContent className="p-6">
              {sent ? (
                <div className="text-center py-8">
                  <h3 className="font-heading text-xl font-semibold text-foreground mb-2">
                    Thanks — message received.
                  </h3>
                  <p className="text-foreground/80">We'll be in touch within 1–2 business days.</p>
                  <Button variant="outline" className="mt-4" onClick={() => setSent(false)}>
                    Send another
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="name">Name</Label>
                      <Input
                        id="name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <Label htmlFor="email">Email</Label>
                      <Input
                        id="email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="subject">Subject (optional)</Label>
                    <Input
                      id="subject"
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      rows={6}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      required
                    />
                  </div>
                  <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" /> Sending…
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" /> Send message
                      </>
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="prose prose-lg max-w-none">
          <h2 className="font-heading text-2xl font-bold text-foreground mt-10 mb-3">
            What we can help with
          </h2>
          <ul className="list-disc pl-6 space-y-1 text-foreground">
            <li>Bugs, glitches, or unexpected calculator behaviour</li>
            <li>Out-of-date LBTT bands or regional overbid figures</li>
            <li>Suggestions for new guides or calculator features</li>
            <li>Press, partnership, or affiliate enquiries</li>
            <li>GDPR / data deletion requests</li>
          </ul>

          <h2 className="font-heading text-2xl font-bold text-foreground mt-8 mb-3">
            What we can't help with
          </h2>
          <p className="text-foreground">
            We can't give you regulated mortgage advice, recommend specific lenders, or tell you
            whether you'll pass a particular bank's underwriting. For that you need an FCA-regulated
            mortgage broker — there's a "speak to a broker" option built into the calculator results
            page that connects you with one.
          </p>
        </div>
      </div>
    </SiteLayout>
  );
};

export default Contact;
