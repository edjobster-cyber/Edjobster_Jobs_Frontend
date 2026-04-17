import { FormField as FormFieldType } from "@/types/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { CalendarIcon, Check, ChevronDownIcon, ChevronsDown, ChevronsUpDown } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import { useState } from "react";
import { FormControl, FormField, FormItem, FormLabel } from "../ui/form";
import { COUNTRY_CALLING_CODES } from "@/data/calling-codes";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { currencies } from "currency-formatter";

interface FormFieldRendererProps {
  field: FormFieldType;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  disabled?: boolean;
}

export const FormFieldRenderer = ({ field, value, onChange, error, disabled = false }: FormFieldRendererProps) => {
  const [tagInput, setTagInput] = useState("");
  const [comboOpen, setComboOpen] = useState(false);
  const [multiOpen, setMultiOpen] = useState(false);

  const renderField = () => {
    switch (field.type) {
      case "Single Line":
        return (
          <Input
            placeholder={field.placeholder}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            className={cn(error ? "border-destructive" : "", disabled && "bg-muted/50 cursor-not-allowed")}
            disabled={disabled}
          />
        );

      case "Multi-Line":
        return (
          <Textarea
            placeholder={field.placeholder}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            className={cn("min-h-[100px]", error && "border-destructive", disabled && "bg-muted/50 cursor-not-allowed")}
            disabled={disabled}
          />
        );

      case "Email":
        return (
          <Input
            type="email"
            placeholder={field.placeholder}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
            className={cn(error ? "border-destructive" : "", disabled && "bg-muted/50 cursor-not-allowed")}
            disabled={disabled}
          />
        );

      case "Phone":
        const phoneValue = typeof value === "string" ? value : "";
        const match = phoneValue.match(/^\+(\d{1,3})\s*(.*)$/);
        const parsedCode = match ? `+${match[1]}` : "+91";
        const localNumber = match ? match[2] : phoneValue;
        return (
          <div className="flex gap-2">
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className={cn(
                    "w-[160px] justify-between",
                    error ? "border-destructive" : "",
                    disabled && "bg-muted/50 cursor-not-allowed"
                  )}
                  disabled={disabled}
                >
                  {parsedCode || "Select code"}
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[300px] p-0">
                <Command>
                  <CommandInput placeholder="Search country..." />
                  <CommandList>
                    <CommandEmpty>No country found.</CommandEmpty>
                    <CommandGroup className="max-h-[300px] overflow-y-auto">
                      {COUNTRY_CALLING_CODES.map((c) => (
                        <CommandItem
                          key={`${c.name}-${c.code}`}
                          value={`${c.name} ${c.code}`}
                          onSelect={() => onChange(`${c.code} ${localNumber || ""}`)}
                          className="cursor-pointer"
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              parsedCode === c.code ? "opacity-100" : "opacity-0"
                            )}
                          />
                          ({c.code}) {c.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
            <Input
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={field.placeholder}
              value={localNumber || ""}
              onChange={(e) => onChange(`${parsedCode} ${e.target.value.replace(/\D/g, "").slice(0, 10)}`)}
              className={cn(error ? "border-destructive" : "", disabled && "bg-muted/50 cursor-not-allowed")}
              disabled={disabled}
            />
          </div>
        );

      case "Number":
        return (
          field.name?.toLowerCase() === "pincode" ? (
            <Input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder={field.placeholder}
              value={value || ""}
              onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))}
              className={cn(error ? "border-destructive" : "", disabled && "bg-muted/50 cursor-not-allowed")}
              disabled={disabled}
            />
          ) : (
            <Input
              type="number"
              placeholder={field.placeholder}
              value={value || ""}
              onChange={(e) => onChange(e.target.value)}
              className={cn(error ? "border-destructive" : "", disabled && "bg-muted/50 cursor-not-allowed")}
              disabled={disabled}
            />
          )
        );

      case "Date":
        // return (
        //   <Popover>
        //     <PopoverTrigger asChild>
        //       <Button
        //         variant="outline"
        //         className={cn(
        //           "w-full justify-start text-left font-normal",
        //           !value && "text-muted-foreground",
        //           disabled && "bg-muted/50 cursor-not-allowed",
        //           error && "border-destructive"
        //         )}
        //         disabled={disabled}
        //       >
        //         <CalendarIcon className="mr-2 h-4 w-4" />
        //         {value ? format(new Date(value), "PPP") : <span>{field.placeholder}</span>}
        //       </Button>
        //     </PopoverTrigger>
        //     <PopoverContent className="w-auto p-0">
        //       <Calendar
        //         mode="single"
        //         selected={value ? new Date(value) : undefined}
        //         onSelect={(date) => onChange(date?.toISOString())}
        //         initialFocus
        //       />
        //     </PopoverContent>
        //   </Popover>
        // );
        const [open, setOpen] = useState(false);
        return (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal",
                  !value && "text-muted-foreground",
                  disabled && "bg-muted/50 cursor-not-allowed",
                  error && "border-destructive"
                )}
                disabled={disabled}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {value ? (() => {
                  const date = new Date(value);
                  return !isNaN(date.getTime()) ? format(date, "PPP") : field.placeholder || 'Select a date';
                })() : <span>{field.placeholder || 'Select a date'}</span>}
              </Button>
            </PopoverTrigger>

            <PopoverContent className="w-auto p-0">
              <Calendar
                mode="single"
                selected={value ? new Date(value) : undefined}
                onSelect={(date) => {
                  onChange(date?.toISOString());
                  setOpen(false); // ← Close popover after selecting a date
                }}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        )
      case "Pick List":
        return (
          (() => {
            const isObjectOptions = field.name === "country" || field.name === "state" || field.name === "city" || field.name === "subject";
            const items = isObjectOptions
              ? (field.options || []).map((o: any) => ({ value: o.value, label: o.label }))
              : (field.options || []).map((code: any) => {
                if (field.name === "salary_currency") {
                  const cur = currencies.find((c) => c.code === code);
                  const symbol = cur?.symbol ? `${cur.symbol} ` : "";
                  return { value: code, label: `${symbol}${code}` };
                }
                return { value: code, label: code };
              });

            const selectedId = typeof value === "object" && value !== null ? value.id : value;
            const selected = items.find((i: any) => i.value === (selectedId ?? ""));

            return (
              <Popover open={comboOpen} onOpenChange={setComboOpen}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={comboOpen}
                    disabled={disabled}
                    className={cn(
                      "w-full justify-between text-left overflow-hidden",
                      error && "border-destructive",
                      disabled && "bg-muted/50 cursor-not-allowed"
                    )}
                  >
                    <span className="truncate normal-case">
                      {selected ? selected.label : field.placeholder}
                    </span>
                    <ChevronDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                  <Command>
                    <CommandInput placeholder={`Search ${field.label?.toLowerCase() || "options"}...`} disabled={disabled} />
                    <CommandEmpty>No option found.</CommandEmpty>
                    <CommandList>
                      <CommandGroup>
                        {items.map((item: any) => (
                          <CommandItem
                            key={item.value}
                            value={item.label}
                            onSelect={() => {
                              setComboOpen(false);
                              if (isObjectOptions) {
                                onChange({ id: item.value, name: item.label });
                              } else {
                                onChange(item.value);
                              }
                            }}
                          >
                            <Check className={cn("mr-2 h-4 w-4", selected?.value === item.value ? "opacity-100" : "opacity-0")} />
                            <span className="truncate normal-case">{item.label}</span>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            );
          })()
        );

      case "Multi Select":
        const selectedValues = value || [];
        const isObjectOptionsMulti = field.name === "subject";
        const multiItems = (field.options || []).map((o: any) =>
          isObjectOptionsMulti ? { value: o.value, label: o.label } : { value: o, label: o }
        );
        return (
          <Popover open={multiOpen} onOpenChange={setMultiOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={multiOpen}
                disabled={disabled}
                className={cn(
                  "w-full justify-between text-left overflow-hidden",
                  error && "border-destructive",
                  disabled && "bg-muted/50 cursor-not-allowed"
                )}
              >
                <span className="truncate normal-case">
                  {field.placeholder}
                </span>
                <ChevronDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
              <Command>
                <CommandInput placeholder={`Search ${field.label?.toLowerCase() || "options"}...`} disabled={disabled} />
                <CommandEmpty>No option found.</CommandEmpty>
                <CommandList>
                  <CommandGroup>
                    {multiItems.map((item: any) => {
                      const exists = isObjectOptionsMulti
                        ? selectedValues.some((v: any) => (typeof v === "object" ? v.id : v) === item.value)
                        : selectedValues.includes(item.value);
                      return (
                        <CommandItem
                          key={item.value}
                          value={item.label}
                          onSelect={() => {
                            if (!exists) {
                              if (isObjectOptionsMulti) {
                                onChange([...selectedValues, { id: item.value, name: item.label }]);
                              } else {
                                onChange([...selectedValues, item.value]);
                              }
                            }
                          }}
                        >
                          <Check className={cn("mr-2 h-4 w-4", exists ? "opacity-100" : "opacity-0")} />
                          <span className="truncate normal-case">{item.label}</span>
                        </CommandItem>
                      );
                    })}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        );

      case "Checkbox":
        return (

          <div className="flex items-center space-x-2">
            <Checkbox
              checked={value || false}
              onCheckedChange={onChange}
              id={`checkbox-${field.id}`}
              // className="rounded-[0px]"
              className="h-5 w-5 rounded border-2 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
            />
            <label
              htmlFor={`checkbox-${field.id}`}
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              {field.label}
            </label>
          </div>
          // <FormField
          //   control={field?.control}  // Uncomment this line
          //   name={field?.name}
          //   render={({ field }) => (
          //     <FormItem className="flex flex-row items-start space-x-3 space-y-0 md:col-span-2">
          //       <FormControl>
          //         <Checkbox
          //           checked={field.value}
          //           onCheckedChange={field.onChange}
          //         />
          //       </FormControl>
          //       <div className="space-y-1 leading-none">
          //         <FormLabel>{field?.label}</FormLabel>
          //       </div>
          //     </FormItem>
          //   )}
          // />
        );

      case "Tags":
        const tags = value || [];
        return (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                placeholder={field.placeholder}
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === "Enter" && tagInput.trim()) {
                    e.preventDefault();
                    onChange([...tags, tagInput.trim()]);
                    setTagInput("");
                  }
                }}
                className={cn(error ? "border-destructive" : "", disabled && "bg-muted/50 cursor-not-allowed")}
                disabled={disabled}
              />
              <Button
                type="button"
                onClick={() => {
                  if (tagInput.trim()) {
                    onChange([...tags, tagInput.trim()]);
                    setTagInput("");
                  }
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {tags.map((tag: string, idx: number) => (
                <Badge key={idx} variant="secondary" className="gap-1">
                  {tag}
                  <X
                    className="w-3 h-3 cursor-pointer"
                    onClick={() => onChange(tags.filter((_: string, i: number) => i !== idx))}
                  />
                </Badge>
              ))}
            </div>
          </div>
        );

      default:
        return (
          <Input
            placeholder={field.placeholder}
            value={value || ""}
            onChange={(e) => onChange(e.target.value)}
          />
        );
    }
  };

  if (field.type === "Checkbox") {
    return (
      <div className="space-y-2">
        {renderField()}
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Label htmlFor={`field-${field.id}`}>
        {field.label}
        {field.required && <span className="text-destructive ml-1">*</span>}
      </Label>
      {renderField()}
      {field.type === "Multi Select" && value && value.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {value?.map((val: any, idx: number) => (
            <Badge key={idx} variant="secondary" className="gap-1">
              {typeof val === "object" && val !== null ? val.name : String(val)}
              <X
                className="w-3 h-3 cursor-pointer"
                onClick={() => onChange(value.filter((_: any, i: number) => i !== idx))}
              />
            </Badge>
          ))}
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
};
