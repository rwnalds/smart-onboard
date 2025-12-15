import { getSubmissions } from "@/app/actions";
import FlowBuilder from "@/components/FlowBuilder";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  AgencyConfig,
  FlowConfig,
  Submission,
  User,
  UserOrganization,
} from "@/types";
import {
  Briefcase,
  Building2,
  Check,
  Code,
  Copy,
  ExternalLink,
  FileText,
  GitBranch,
  Hash,
  MessageCircle,
  Palette,
  Play,
  Save,
  Target,
  Users,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface Props {
  user: User;
  organization: UserOrganization;
  config: AgencyConfig;
  onSave: (config: AgencyConfig) => void;
  onStart: () => void;
  onLogout: () => void;
}

const AdminDashboard: React.FC<Props> = ({
  user,
  organization,
  config,
  onSave,
  onStart,
  onLogout,
}) => {
  const [formData, setFormData] = useState<AgencyConfig>(config);
  const [isSaved, setIsSaved] = useState(false);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [isCopied, setIsCopied] = useState(false);

  // Update formData when config prop changes
  useEffect(() => {
    setFormData(config);
  }, [config]);

  // Load submissions
  useEffect(() => {
    const loadSubmissions = async () => {
      const data = await getSubmissions(organization.id);
      setSubmissions(data);
    };
    loadSubmissions();
  }, [organization.id]);

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setIsSaved(false);
  };

  const handleThemeChange = (
    key: keyof AgencyConfig["theme"],
    value: string
  ) => {
    setFormData((prev) => ({
      ...prev,
      theme: { ...prev.theme, [key]: value },
    }));
    setIsSaved(false);
  };

  const handleSave = () => {
    onSave(formData);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleFlowChange = useCallback((flow: FlowConfig) => {
    setFormData((prev) => ({
      ...prev,
      flowConfig: flow,
    }));
    setIsSaved(false);
  }, []);

  const copyLink = () => {
    const link = `${window.location.origin}/onboard/${organization.slug}`;
    navigator.clipboard.writeText(link);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const formUrl = `${window.location.origin}/onboard/${organization.slug}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Tabs defaultValue="setup" className="space-y-6">
        <TabsList>
          <TabsTrigger value="setup">Setup</TabsTrigger>
          <TabsTrigger value="flow">
            <GitBranch className="h-4 w-4 mr-2" />
            Flow Design
          </TabsTrigger>
          <TabsTrigger value="submissions">
            Submissions
            {submissions.length > 0 && (
              <Badge variant="secondary" className="ml-2">
                {submissions.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        <TabsContent value="setup" className="space-y-6">
          {/* Share Form Card */}
          <Card>
            <CardHeader>
              <CardTitle>Share Form</CardTitle>
              <CardDescription>
                Share this URL with your clients to start collecting responses
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input value={formUrl} readOnly className="font-mono text-sm" />
                <Button
                  variant="outline"
                  size="icon"
                  onClick={copyLink}
                  className="shrink-0"
                >
                  {isCopied ? (
                    <Check className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => window.open(formUrl, "_blank")}
                  className="shrink-0"
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
                <Dialog>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="icon" className="shrink-0">
                      <Code className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Embed on your website</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <p className="text-sm text-muted-foreground">
                        Copy and paste this code snippet into your
                        website&apos;s HTML where you want the button to appear.
                      </p>
                      <div className="relative rounded-md bg-muted p-4">
                        <pre className="text-xs overflow-x-auto whitespace-pre-wrap break-all font-mono">
                          {`<script src="${window.location.origin}/embed.js"></script>
<script>
  SmartOnboard.init({
    selector: "#your-button-id",
    slug: "${organization.slug}",
  });
</script>`}
                        </pre>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="absolute top-2 right-2 h-8 w-8"
                          onClick={() => {
                            const code = `<script src="${window.location.origin}/embed.js"></script>
<script>
  SmartOnboard.init({
    selector: "#your-button-id",
    slug: "${organization.slug}",
  });
</script>`;
                            navigator.clipboard.writeText(code);
                            setIsCopied(true);
                            setTimeout(() => setIsCopied(false), 2000);
                          }}
                        >
                          {isCopied ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <Button onClick={onStart} className="w-full sm:w-auto">
                <Play className="h-4 w-4 mr-2" />
                Preview Form
              </Button>
            </CardContent>
          </Card>

          {/* Basic Information Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Basic Information</CardTitle>
              </div>
              <CardDescription>
                Tell us about your agency to personalize the form
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="name">Agency Name</Label>
                  </div>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Acme Design Studio"
                  />
                  <p className="text-xs text-muted-foreground">
                    Your agency&apos;s name as clients will see it
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Briefcase className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="industry">Industry</Label>
                  </div>
                  <Input
                    id="industry"
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    placeholder="Digital Marketing & Automation"
                  />
                  <p className="text-xs text-muted-foreground">
                    Helps AI understand your business context
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <Label htmlFor="description">Agency Description</Label>
                </div>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="We help e-commerce brands scale using paid ads and email automation..."
                  rows={3}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  A brief overview of your services and what makes you unique
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-muted-foreground" />
                  <Label htmlFor="targetAudience">Target Audience</Label>
                </div>
                <Input
                  id="targetAudience"
                  name="targetAudience"
                  value={formData.targetAudience}
                  onChange={handleChange}
                  placeholder="E-commerce store owners making $10k+ monthly"
                />
                <p className="text-xs text-muted-foreground">
                  Who are your ideal clients? This helps tailor questions to
                  their context
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Onboarding Strategy Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Target className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Onboarding Strategy</CardTitle>
              </div>
              <CardDescription>
                Define what information you want to collect and how
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-muted-foreground" />
                  <Label htmlFor="onboardingGoal">Information Goals</Label>
                </div>
                <Textarea
                  id="onboardingGoal"
                  name="onboardingGoal"
                  value={formData.onboardingGoal}
                  onChange={handleChange}
                  placeholder="Current revenue, growth targets, pain points, budget, timeline..."
                  rows={3}
                  className="resize-none"
                />
                <p className="text-xs text-muted-foreground">
                  What key information do you need to qualify and serve clients
                  effectively?
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="tone">Conversation Tone</Label>
                  </div>
                  <Select
                    value={formData.tone}
                    onValueChange={(value) =>
                      setFormData((prev) => ({ ...prev, tone: value }))
                    }
                  >
                    <SelectTrigger id="tone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Professional & Formal">
                        Professional & Formal
                      </SelectItem>
                      <SelectItem value="Friendly & Casual">
                        Friendly & Casual
                      </SelectItem>
                      <SelectItem value="Enthusiastic & Energetic">
                        Enthusiastic & Energetic
                      </SelectItem>
                      <SelectItem value="Empathetic & Supportive">
                        Empathetic & Supportive
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    How the AI should communicate with clients
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Hash className="h-4 w-4 text-muted-foreground" />
                    <Label htmlFor="maxQuestions">Max Questions</Label>
                  </div>
                  <Input
                    id="maxQuestions"
                    name="maxQuestions"
                    type="number"
                    min="3"
                    max="15"
                    value={formData.maxQuestions}
                    onChange={handleChange}
                  />
                  <p className="text-xs text-muted-foreground">
                    Keep it short (5-8) for better completion rates
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Theme Customization Card */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Palette className="h-5 w-5 text-muted-foreground" />
                <CardTitle>Brand Colors</CardTitle>
              </div>
              <CardDescription>
                Match the form to your brand identity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Color Preview */}
              <div
                className="rounded-lg p-6 border-2 transition-all bg-muted/20"
                style={{
                  backgroundColor: formData.theme.backgroundColor,
                  borderColor: formData.theme.primaryColor,
                }}
              >
                <div className="space-y-3">
                  <h3
                    className="font-semibold text-lg"
                    style={{ color: formData.theme.textColor }}
                  >
                    Form Preview
                  </h3>
                  <p
                    className="text-sm opacity-80"
                    style={{ color: formData.theme.textColor }}
                  >
                    This is how your form colors will look to clients
                  </p>
                  <div
                    className="inline-flex px-4 py-2 rounded-md text-white text-sm font-medium"
                    style={{ backgroundColor: formData.theme.primaryColor }}
                  >
                    Next Question
                  </div>
                </div>
              </div>

              {/* Color Pickers */}
              <div className="grid gap-6 sm:grid-cols-3">
                <div className="space-y-2">
                  <Label
                    htmlFor="primaryColor"
                    className="flex items-center gap-2"
                  >
                    <div
                      className="w-4 h-4 rounded border"
                      style={{ backgroundColor: formData.theme.primaryColor }}
                    />
                    Primary Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="primaryColor"
                      type="color"
                      value={formData.theme.primaryColor}
                      onChange={(e) =>
                        handleThemeChange("primaryColor", e.target.value)
                      }
                      className="w-14 h-10 cursor-pointer p-1"
                    />
                    <Input
                      type="text"
                      value={formData.theme.primaryColor}
                      onChange={(e) =>
                        handleThemeChange("primaryColor", e.target.value)
                      }
                      className="flex-1 font-mono text-xs"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Buttons and accents
                  </p>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="backgroundColor"
                    className="flex items-center gap-2"
                  >
                    <div
                      className="w-4 h-4 rounded border"
                      style={{
                        backgroundColor: formData.theme.backgroundColor,
                      }}
                    />
                    Background
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="backgroundColor"
                      type="color"
                      value={formData.theme.backgroundColor}
                      onChange={(e) =>
                        handleThemeChange("backgroundColor", e.target.value)
                      }
                      className="w-14 h-10 cursor-pointer p-1"
                    />
                    <Input
                      type="text"
                      value={formData.theme.backgroundColor}
                      onChange={(e) =>
                        handleThemeChange("backgroundColor", e.target.value)
                      }
                      className="flex-1 font-mono text-xs"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Page background
                  </p>
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="textColor"
                    className="flex items-center gap-2"
                  >
                    <div
                      className="w-4 h-4 rounded border"
                      style={{ backgroundColor: formData.theme.textColor }}
                    />
                    Text Color
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="textColor"
                      type="color"
                      value={formData.theme.textColor}
                      onChange={(e) =>
                        handleThemeChange("textColor", e.target.value)
                      }
                      className="w-14 h-10 cursor-pointer p-1"
                    />
                    <Input
                      type="text"
                      value={formData.theme.textColor}
                      onChange={(e) =>
                        handleThemeChange("textColor", e.target.value)
                      }
                      className="flex-1 font-mono text-xs"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Main text color
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Save Button */}
          <div className="flex justify-end">
            <Button onClick={handleSave} size="lg" disabled={isSaved}>
              {isSaved ? (
                <>
                  <Check className="h-4 w-4 mr-2" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Save Configuration
                </>
              )}
            </Button>
          </div>
        </TabsContent>

        <TabsContent value="flow" className="space-y-6">
          <div className="space-y-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <GitBranch className="h-5 w-5 text-muted-foreground" />
                <h2 className="text-xl font-semibold text-foreground">
                  Visual Flow Builder
                </h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Create a step-by-step sequence for your onboarding flow. The AI
                will prioritize gathering information based on your flow stages.
              </p>
            </div>

            <FlowBuilder
              initialFlow={formData.flowConfig}
              onFlowChange={handleFlowChange}
            />

            <div className="flex justify-end pt-4">
              <Button onClick={handleSave} size="lg" disabled={isSaved}>
                {isSaved ? (
                  <>
                    <Check className="h-4 w-4 mr-2" />
                    Saved!
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Flow
                  </>
                )}
              </Button>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="submissions" className="space-y-6">
          {submissions.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground text-center">
                  No submissions yet. Share your form to start collecting
                  responses.
                </p>
                <Button onClick={copyLink} variant="outline" className="mt-4">
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Form Link
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <Card key={submission.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">
                          {submission.clientName ||
                            `Submission ${submission.id.slice(0, 8)}`}
                        </CardTitle>
                        <CardDescription>
                          {new Date(submission.timestamp).toLocaleDateString()}{" "}
                          at{" "}
                          {new Date(submission.timestamp).toLocaleTimeString()}
                        </CardDescription>
                      </div>
                      <Badge variant="secondary">
                        {submission.answers.length} answers
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label className="text-sm font-semibold">
                        AI Summary
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        {submission.summary}
                      </p>
                    </div>

                    <Separator />

                    <div className="space-y-3">
                      <Label className="text-sm font-semibold">Responses</Label>
                      {submission.answers.map((answer, idx) => (
                        <div key={idx} className="space-y-1">
                          <p className="text-sm font-medium">
                            {answer.questionText}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {Array.isArray(answer.value)
                              ? answer.value.join(", ")
                              : String(answer.value)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default AdminDashboard;
