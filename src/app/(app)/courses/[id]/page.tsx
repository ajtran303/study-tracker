"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";
import { CourseHeader } from "@/components/courses/course-header";
import { TopicList } from "@/components/courses/topic-list";
import { AssignmentList } from "@/components/courses/assignment-list";
import { ExamList } from "@/components/courses/exam-list";

interface Topic {
  id: string;
  title: string;
  chapter: number;
  assignedDate: string | null;
  status: "NOT_STARTED" | "STARTED" | "DONE";
}

interface Assignment {
  id: string;
  title: string;
  type: "LAB" | "PROJECT" | "DISCUSSION" | "HOMEWORK";
  dueDate: string | null;
  status: "PENDING" | "DONE";
}

interface ExamTopic {
  id: string;
  topicId: string;
  topic?: {
    id: string;
    chapter: number;
    title: string;
  };
}

interface Exam {
  id: string;
  title: string;
  type: "QUIZ" | "MIDTERM" | "FINAL";
  dueDate: string | null;
  status: "UPCOMING" | "COMPLETED";
  examTopics: ExamTopic[];
}

interface Course {
  id: string;
  code: string;
  title: string;
  instructor: string | null;
  term: string | null;
  color: string;
  status: string;
  topics: Topic[];
  assignments: Assignment[];
  exams: Exam[];
}

function DetailSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-4 w-20" />
      <div className="space-y-2">
        <Skeleton className="h-7 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
        <Skeleton className="h-6 w-24" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-20" />
      </div>
      <Skeleton className="h-10 w-full" />
      <div className="space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

export default function CourseDetailPage() {
  const params = useParams<{ id: string }>();
  const [course, setCourse] = useState<Course | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchCourse() {
      try {
        const res = await fetch(`/api/v1/courses/${params.id}`);
        if (!res.ok) {
          setError("Course not found");
          return;
        }
        const json = await res.json();
        setCourse(json.data);
      } catch {
        setError("Failed to load course");
      } finally {
        setLoading(false);
      }
    }
    fetchCourse();
  }, [params.id]);

  const handleCourseUpdate = useCallback(
    (updated: {
      id: string;
      code: string;
      title: string;
      instructor: string | null;
      term: string | null;
      color: string;
      status: string;
    }) => {
      setCourse((prev) => (prev ? { ...prev, ...updated } : prev));
    },
    []
  );

  const handleTopicsChange = useCallback((topics: Topic[]) => {
    setCourse((prev) => (prev ? { ...prev, topics } : prev));
  }, []);

  const handleAssignmentsChange = useCallback(
    (assignments: Assignment[]) => {
      setCourse((prev) => (prev ? { ...prev, assignments } : prev));
    },
    []
  );

  const handleExamsChange = useCallback((exams: Exam[]) => {
    setCourse((prev) => (prev ? { ...prev, exams } : prev));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <DetailSkeleton />
      </div>
    );
  }

  if (error || !course) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-6">
        <p className="text-center text-muted-foreground">
          {error ?? "Course not found"}
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <CourseHeader course={course} onUpdate={handleCourseUpdate} />

      <Separator className="my-6" />

      <Tabs defaultValue="topics">
        <TabsList className="w-full">
          <TabsTrigger value="topics" className="flex-1">
            Topics ({course.topics.length})
          </TabsTrigger>
          <TabsTrigger value="assignments" className="flex-1">
            Assignments ({course.assignments.length})
          </TabsTrigger>
          <TabsTrigger value="exams" className="flex-1">
            Exams ({course.exams.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="topics">
          <TopicList
            topics={course.topics}
            onTopicsChange={handleTopicsChange}
          />
        </TabsContent>

        <TabsContent value="assignments">
          <AssignmentList
            assignments={course.assignments}
            onAssignmentsChange={handleAssignmentsChange}
          />
        </TabsContent>

        <TabsContent value="exams">
          <ExamList
            exams={course.exams}
            onExamsChange={handleExamsChange}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
