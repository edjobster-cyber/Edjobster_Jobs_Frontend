// import { FormSection, FormData, Question, AnswerData } from "@/types/form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Edit, Edit2 } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@radix-ui/react-collapsible";
import { useState } from "react";

interface FormSection {
  name: string;
  fields: Array<{
    id: string;
    name: string;
    label: string;
    type?: string;
  }>;
}

interface PreviewSubmitStepProps {
  sections: {
    data: {
      form: FormSection[];
    };
  };
  candidateData: any;
  questions: any[];
  answers: any;
  onEdit?: (step: number) => void;
  attachments: any;
}

export const PreviewSubmitStep = ({
  sections,
  candidateData,
  questions,
  answers,
  attachments,
  onEdit,
}: PreviewSubmitStepProps) => {
  const formatValue = (value: any, type: string): string => {
    if (!value) return "Not provided";
    if (type === "Date") {
      return new Date(value).toLocaleDateString();
    }
    if (Array.isArray(value)) {
      return value.join(", ");
    }
    if (typeof value === "boolean") {
      return value ? "Yes" : "No";
    }
    return String(value);
  };
  // Initialize all sections as open by default
  const [sectionsOpen, setSectionsOpen] = useState<Record<string, boolean>>(
    sections?.data?.form?.reduce((acc: Record<string, boolean>, section: FormSection) => {
      acc[section.name] = true;
      return acc;
    }, {}) || {}
  );

  const toggleSection = (section: keyof typeof sectionsOpen) => {
    setSectionsOpen((prev) => ({ ...prev, [section]: !prev[section] }));
  };
  const InfoRow = ({ label, value }: { label: string; value: string }) => (
    <div className="flex justify-between py-2">
      <span className="text-muted-foreground">{label}:</span>
      <span className="font-medium text-right">{value || "Not provided"}</span>
    </div>
  );

  return (
    <>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-2xl">Review Your Application</CardTitle>
          <Badge variant="secondary" className="gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Ready to Submit
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground mt-2">
          Please review all the information below before submitting your application. You can edit any section if needed.
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Resume */}
        {candidateData.resume && (
          <div className="p-4 bg-primary/5 border border-primary/20 rounded-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-semibold">Resume Uploaded</p>
                <p className="text-sm text-muted-foreground">{candidateData.resume}</p>
              </div>
              <Button variant="outline" size="sm" onClick={() => onEdit(1)}>
                <Edit className="h-3 w-3 mr-1" />
                Change
              </Button>
            </div>
          </div>
        )}
        {sections?.data?.form?.map((section) => {
          const isExperience = section.name === "Experience";
          const isEducation = section.name === "Education";

          if (isExperience) {
            return (
              <Collapsible open={sectionsOpen[section.name]} onOpenChange={() => toggleSection(section.name)}>
                <div className="border rounded-lg">
                  <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-muted/50 transition-colors">
                    <h3 className="text-lg font-semibold">{section.name}</h3>
                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); onEdit(1); }}>
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-4 pb-4 space-y-4">
                      {candidateData.Experience?.map((exp: any, index: number) => (
                        <div key={exp.id} className="space-y-2">
                          <h4 className="font-semibold text-sm">Experience {index + 1}</h4>
                          <div className="pl-4 space-y-1">
                            <InfoRow label="Company" value={exp.name_of_company} />
                            <InfoRow label="Designation" value={exp.designation} />
                            {exp.job_responsibilities && <InfoRow label="Responsibilities" value={exp.job_responsibilities} />}
                            {exp.from_date && <InfoRow label="Start Date" value={exp.from_date} />}
                            {exp.to_date && <InfoRow label="End Date" value={exp.to_date} />}
                          </div>
                          {index < candidateData.Experience.length - 1 && <Separator className="mt-4" />}
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          }

          if (isEducation) {
            return (
              <Collapsible open={sectionsOpen[section.name]} onOpenChange={() => toggleSection(section.name)}>
                <div className="border rounded-lg">
                  <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-muted/50 transition-colors">
                    <h3 className="text-lg font-semibold">{section.name}</h3>
                    <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); onEdit(1); }}>
                      <Edit className="h-3 w-3 mr-1" />
                      Edit
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <div className="px-4 pb-4 space-y-4">
                      {candidateData.Education?.map((edu: any, index: number) => (
                        <div key={edu.id} className="space-y-2">
                          <h4 className="font-semibold text-sm">Education {index + 1}</h4>
                          <div className="pl-4 space-y-1">
                            <InfoRow label="School/University" value={edu.school_name} />
                            <InfoRow label="Degree" value={edu.education_degree} />
                            {edu.education_specialization && <InfoRow label="Specialization" value={edu.education_specialization} />}
                            {edu.start_date && <InfoRow label="Start Date" value={edu.start_date} />}
                            {edu.end_date && <InfoRow label="End Date" value={edu.end_date} />}
                          </div>
                          {index < candidateData.Education.length - 1 && <Separator className="mt-4" />}
                        </div>
                      ))}
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            )
          }
          return (
            <Collapsible open={sectionsOpen[section.name]} onOpenChange={() => toggleSection(section.name)}>
              <div className="border rounded-lg">
                <CollapsibleTrigger className="flex items-center justify-between w-full p-4 hover:bg-muted/50 transition-colors">
                  <h3 className="text-lg font-semibold">{section.name}</h3>
                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); onEdit(1); }}>
                    <Edit className="h-3 w-3 mr-1" />
                    Edit
                  </Button>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <div className="px-4 pb-4 space-y-1">
                    {section.fields?.map((field, index) => {
                      let value = candidateData[section.name]?.[field.name];
                      if (value && typeof value === 'object') {
                        if (value?.name) {
                          value = value?.name;
                        }
                      }
                      if (value === undefined || value === null || value === "") return null;
                      if (field.name ==="skill") {
                        return (
                          <div>
                            {value?.map((item: any, idx: any) => (
                              <Badge key={idx} variant="secondary" className="text-xs m-1">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        );
                      }
                      return (
                        <InfoRow
                          key={field.id}
                          label={field.label}
                          value={formatValue(value, field.type)}
                        />
                      );
                    })}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          );
        })}

        {/* Attachments */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="bg-muted/30">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">Attachments</CardTitle>
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(1)}
                  className="gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-2">
              <div className="flex justify-between py-2">
                <p className="text-sm text-muted-foreground">Resume</p>
                <p className="text-sm font-medium">
                  {attachments.resume ? attachments.resume.name : 'Not uploaded'}
                </p>
              </div>
              <div className="flex justify-between py-2">
                <p className="text-sm text-muted-foreground">Cover Letter</p>
                <p className="text-sm font-medium">
                  {attachments.coverLetter ? attachments.coverLetter.name : 'Not uploaded'}
                </p>
              </div>
              <div className="flex justify-between py-2">
                <p className="text-sm text-muted-foreground">Certificate</p>
                <p className="text-sm font-medium">
                  {attachments.certificate ? attachments.certificate.name : 'Not uploaded'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Assessment Answers */}
        <Card className="border-border/50 shadow-sm">
          <CardHeader className="bg-muted/30">
            <div className="flex items-center justify-between">
              <CardTitle className="text-lg font-semibold">Assessment Answers</CardTitle>
              {onEdit && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(2)}
                  className="gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Edit
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-6">
              {questions?.data?.questions?.map((question, index) => {
                // Find the answer in the nested structure
                const questionAnswer = answers[0]?.data?.questions?.find(
                  (q: any) => q.id === question.id
                );
                const answer = questionAnswer?.candidateAnswer;

                if (!answer || (Array.isArray(answer) && answer.length === 0)) return null;

                return (
                  <div key={question.id} className="mb-4 last:mb-0">
                    <div className="flex gap-3">
                      <span className="flex-shrink-0 text-sm text-muted-foreground">
                        Question {index + 1}
                      </span>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium">{question.question}</p>
                        {Array.isArray(answer) ? (
                          <div className="flex flex-wrap gap-1">
                            {answer.map((item, idx) => (
                              <Badge key={idx} variant="secondary" className="text-xs">
                                {item}
                              </Badge>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">{answer}</p>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Declaration */}
        <Card className="border-border/50 shadow-sm bg-muted/10">
          <CardContent className="pt-6">
            <p className="text-sm text-muted-foreground leading-relaxed">
              By submitting this application, I certify that all information provided is true and accurate to the best of my knowledge. I understand that any false information may result in disqualification from the selection process or termination of employment if hired.
            </p>
          </CardContent>
        </Card>
      </CardContent>
    </>
  );
};
