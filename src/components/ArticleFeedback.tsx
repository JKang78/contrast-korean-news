import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { MessageSquare } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Ideology } from "@/types/news";

interface ArticleFeedbackProps {
  articleId: string;
  currentIdeology: Ideology;
  currentScore: number;
}

const getIdeologyLabel = (ideology: Ideology): string => {
  const labels: Record<Ideology, string> = {
    LEFT: "진보",
    CENTER_LEFT: "중도진보",
    CENTER: "중도",
    CENTER_RIGHT: "중도보수",
    RIGHT: "보수",
  };
  return labels[ideology];
};

export const ArticleFeedback = ({ articleId, currentIdeology, currentScore }: ArticleFeedbackProps) => {
  const [open, setOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [suggestedIdeology, setSuggestedIdeology] = useState<string>("");
  const [suggestedScore, setSuggestedScore] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!comment.trim() && !suggestedIdeology && !suggestedScore) {
      toast.error("최소 하나 이상의 피드백을 입력해주세요.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.from("article_feedback").insert({
        article_id: articleId,
        user_comment: comment.trim() || null,
        suggested_ideology: suggestedIdeology || null,
        suggested_score: suggestedScore ? parseInt(suggestedScore) : null,
      });

      if (error) throw error;

      toast.success("피드백이 제출되었습니다. 감사합니다!");
      setOpen(false);
      setComment("");
      setSuggestedIdeology("");
      setSuggestedScore("");
    } catch (error) {
      console.error("Error submitting feedback:", error);
      toast.error("피드백 제출 중 오류가 발생했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="gap-1">
          <MessageSquare className="h-4 w-4" />
          피드백
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>성향 판별 피드백</DialogTitle>
          <DialogDescription>
            현재 성향: {getIdeologyLabel(currentIdeology)} (점수: {currentScore})
            <br />
            이 기사의 성향 판별이 부적절하다고 생각하시면 피드백을 남겨주세요.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="comment">의견</Label>
            <Textarea
              id="comment"
              placeholder="성향 판별에 대한 의견을 자유롭게 작성해주세요."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="ideology">제안 성향</Label>
              <Select value={suggestedIdeology} onValueChange={setSuggestedIdeology}>
                <SelectTrigger id="ideology">
                  <SelectValue placeholder="선택" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LEFT">진보</SelectItem>
                  <SelectItem value="CENTER_LEFT">중도진보</SelectItem>
                  <SelectItem value="CENTER">중도</SelectItem>
                  <SelectItem value="CENTER_RIGHT">중도보수</SelectItem>
                  <SelectItem value="RIGHT">보수</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="score">제안 점수</Label>
              <Select value={suggestedScore} onValueChange={setSuggestedScore}>
                <SelectTrigger id="score">
                  <SelectValue placeholder="선택" />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => (
                    <SelectItem key={s} value={s.toString()}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => setOpen(false)}>
            취소
          </Button>
          <Button onClick={handleSubmit} disabled={isSubmitting}>
            제출
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
