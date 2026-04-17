import { Question, AnswerData } from "@/types/form";
// import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";

interface ScreeningQuestionsStepProps {
  questions: Question[];
  answers: AnswerData;
  onChange: (answers: AnswerData) => void;
  errors: { [key: string]: string };
  onErrorUpdate?: (errors: { [key: string]: string }) => void;
}

export const ScreeningQuestionsStep = ({
  questions,
  answers,
  onChange,
  errors,
  onErrorUpdate,
}: ScreeningQuestionsStepProps) => {
  // const handleSingleChoice = (question: Question, value: string) => {
  //   onChange({ ...answers, [question.candidateAnswer]: value });
  // };

  // const handleMultiChoice = (question: Question, option: string, checked: boolean) => {
  //   const current = (answers[question.candidateAnswer] as string[]) || [];
  //   const updated = checked ? [...current, option] : current.filter((o) => o !== option);
  //   onChange({ ...answers, [question.candidateAnswer]: updated });
  // };

  // const handleOpenEnded = (question: Question, value: string) => {
  //   onChange({ ...answers, [question.candidateAnswer]: value });
  // };


  const handleAnswerChange = (question: Question, value: string | string[]) => {
    // Clone the existing structure
    const updatedAnswers = Array.isArray(answers) ? [...answers] : [{ data: { questions: [] } }];
    const questionList = updatedAnswers[0].data.questions || [];

    // Find if the question already exists
    const existingIndex = questionList.findIndex((q: any) => q.id === question.id);

    // Update the question list
    if (existingIndex !== -1) {
      // Update existing answer
      questionList[existingIndex] = {
        ...questionList[existingIndex],
        candidateAnswer: value,
      };
    } else {
      // Add a new answer
      questionList.push({
        ...question,
        candidateAnswer: value,
      });
    }
    
    // Clear error if question is answered
    if (errors[question.id] && value && (!Array.isArray(value) || value.length > 0)) {
      const { [question.id]: _, ...remainingErrors } = errors;
      // Update parent's error state if onErrorUpdate is provided
      if (onErrorUpdate) {
        onErrorUpdate(remainingErrors);
      }
    }

    // Update parent's answers state
    onChange(updatedAnswers);
  };

  const answeredCount = answers?.[0]?.data?.questions?.filter((q: any) => 
    q.candidateAnswer !== undefined && 
    q.candidateAnswer !== null && 
    (Array.isArray(q.candidateAnswer) ? q.candidateAnswer.length > 0 : true)
  ).length || 0;

  const progressPercentage = (answeredCount / questions?.data?.questions?.length) * 100;
  return (
    <div className="space-y-6">
      <CardHeader>
        <div className="flex items-center justify-between mb-4">
          <CardTitle className="text-lg sm:text-2xl">Assessment Questions</CardTitle>
          <Badge variant="secondary">
            {answeredCount} of {questions?.data?.questions?.length} answered
          </Badge>
        </div>
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-muted-foreground">
            <span>Completion Progress</span>
            <span>{Math.round(progressPercentage)}%</span>
          </div>
          <Progress value={progressPercentage} className="h-2 bg-[#d9d9d9]" />
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {questions?.data?.questions?.map((question, index) => (
          <div
            key={question.id}
            className="p-6 border rounded-lg bg-muted/20"
            data-has-error={errors[question.id] ? "true" : undefined}
          >
            <div className="flex items-start gap-2 mb-4">
              <Badge variant="outline" className="text-md">{index + 1}</Badge>
              <div className="flex-1">
                <p className="font-semibold text-foreground">
                  {question.question}
                  {question.required && <span className="text-destructive ml-1">*</span>}
                </p>
              </div>
            </div>


            {/* {question.type === "MULTIPLE_CHOICE_SINGLE" && (
                <RadioGroup
                  value={answers[question.candidateAnswer] as string}
                  onValueChange={(value) => handleSingleChoice(question, value)}
                  className="ml-10 space-y-3"
                >
                  {question.options.map((option, idx) => (
                    <div key={idx} className="flex items-center space-x-2">
                      <RadioGroupItem value={option.text} id={`q${question.id}-o${idx}`} />
                      <Label htmlFor={`q${question.id}-o${idx}`} className="font-normal cursor-pointer">
                        {option.text}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              )}

              {question.type === "MULTIPLE_CHOICE_MULTI" && (
                <div className="ml-10 space-y-3">
                  {question.options.map((option, idx) => {
                    const isChecked = ((answers[question.candidateAnswer] as string[]) || []).includes(option.text);
                    return (
                      <div key={idx} className="flex items-center space-x-2">
                        <Checkbox
                          id={`q${question.id}-o${idx}`}
                          checked={isChecked}
                          onCheckedChange={(checked) =>
                            handleMultiChoice(question, option.text, checked as boolean)
                          }
                        />
                        <Label htmlFor={`q${question}-o${idx}`} className="font-normal cursor-pointer">
                          {option.text}
                        </Label>
                      </div>
                    );
                  })}
                </div>
              )}

              {question.type === "OPEN_ENDED" && (
                <Textarea
                  value={(answers[question.candidateAnswer] as string) || ""}
                  onChange={(e) => handleOpenEnded(question, e.target.value)}
                  placeholder="Type your answer here..."
                  className="ml-10 min-h-[120px]"
                />
              )} */}
            {question.type === "MULTIPLE_CHOICE_SINGLE" && (
              <div>
                <RadioGroup
                  value={
                    answers?.[0]?.data?.questions?.find((q: any) => q.id === question.id)?.candidateAnswer || ""
                  }
                  onValueChange={(value) => handleAnswerChange(question, value)}
                  className="ml-10 space-y-3"
                >
                {question.options.map((option, idx) => (
                  <div key={idx} className="flex items-center space-x-2">
                    <RadioGroupItem value={option.text} id={`q${question.id}-o${idx}`} className="h-5 w-5" />
                    <Label htmlFor={`q${question.id}-o${idx}`} className="font-normal cursor-pointer">
                      {option.text}
                    </Label>
                  </div>
                ))}
                </RadioGroup>
                {errors[question.id] && (
                 <Alert variant="destructive" className="mt-2 p-2">
                    <div className="flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {/* <AlertDescription> */}
                      {errors[question.id]}
                    {/* </AlertDescription> */}
                    </div>
                  </Alert>
                )}
              </div>
            )}

            {question.type === "MULTIPLE_CHOICE_MULTI" && (
              <div>
                <div className="ml-10 space-y-3">
                {question.options.map((option, idx) => {
                  const selected =
                    answers?.[0]?.data?.questions?.find((q: any) => q.id === question.id)?.candidateAnswer || [];
                  const isChecked = selected.includes(option.text);

                  return (
                    <div key={idx} className="flex items-center space-x-2">
                      <Checkbox
                        id={`q${question.id}-o${idx}`}
                        checked={isChecked}
                        onCheckedChange={(checked) => {
                          const newSelected = checked
                            ? [...selected, option.text]
                            : selected.filter((o: string) => o !== option.text);
                          handleAnswerChange(question, newSelected);
                        }}
                        className="h-5 w-5 rounded border-2 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                      />
                      <Label htmlFor={`q${question.id}-o${idx}`} className="font-normal cursor-pointer">
                        {option.text}
                      </Label>
                    </div>
                  );
                })}
                </div>
                {errors[question.id] && (
                  <Alert variant="destructive" className="mt-2 p-2">
                    <div className="flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {/* <AlertDescription> */}
                      {errors[question.id]}
                    {/* </AlertDescription> */}
                    </div>
                  </Alert>
                )}
              </div>
            )}

            {question.type === "OPEN_ENDED" && (
              <div>
                {(() => {
                  const currentValue =
                    answers?.[0]?.data?.questions?.find((q: any) => q.id === question.id)?.candidateAnswer || "";
                  const maxChars = 100;
                  return (
                    <>
                      <Textarea
                        value={currentValue}
                        onChange={(e) => handleAnswerChange(question, e.target.value)}
                        placeholder="Type your answer here..."
                        className="min-h-[120px]"
                        maxLength={maxChars}
                      />
                      <div className="text-xs text-muted-foreground text-right mt-1">
                        {currentValue.length}/{maxChars}
                      </div>
                    </>
                  );
                })()}
                {errors[question.id] && (
                  <Alert variant="destructive" className="mt-2 p-2">
                    <div className="flex items-center gap-1">
                    <AlertCircle className="h-4 w-4" />
                    {/* <AlertDescription> */}
                      {errors[question.id]}
                    {/* </AlertDescription> */}
                    </div>
                  </Alert>
                )}
              </div>
            )}


            {errors[question.candidateAnswer] && (
              <p className="text-sm text-destructive ml-10">{errors[question.candidateAnswer]}</p>
            )}
          </div>
        ))}
      </CardContent>
    </div>
  );
};
