import { ProficiencyLevel } from './types';

// One topic per day, asked at the learner's level. Follow-ups give people more to say:
// beginners get simple, concrete nudges; experts get reasons, trade-offs and counterarguments.
export interface DailyPrompt {
    question: string;
    followUps: string[];
}

type Topic = Record<ProficiencyLevel, DailyPrompt>;

const TOPICS: Topic[] = [
    {
        Beginner: {
            question: "What is your favorite food?",
            followUps: ["When do you eat it?", "Who do you eat it with?"],
        },
        Intermediate: {
            question: "Describe a meal that means something to you.",
            followUps: ["When did you first have it?", "How is it made?", "Would you change anything about it?"],
        },
        Expert: {
            question: "Is food culture becoming the same everywhere, or is it getting more local?",
            followUps: [
                "Give an example from where you live.",
                "What is gained and what is lost when a dish spreads around the world?",
                "Should restaurants keep recipes \"authentic\", or let them change?",
            ],
        },
    },
    {
        Beginner: {
            question: "What do you do on the weekend?",
            followUps: ["What did you do last Saturday?", "What do you want to do next weekend?"],
        },
        Intermediate: {
            question: "Describe your perfect weekend from start to finish.",
            followUps: ["How is it different from a normal weekend?", "Who would you spend it with?", "What stops you from having it more often?"],
        },
        Expert: {
            question: "Should a four-day work week become the standard?",
            followUps: [
                "Who would benefit most, and who might lose out?",
                "How would it change the way people spend their free time?",
                "Answer the strongest argument against your view.",
            ],
        },
    },
    {
        Beginner: {
            question: "Describe the place where you live.",
            followUps: ["What can you see from your window?", "What do you like about it?"],
        },
        Intermediate: {
            question: "How has your city or town changed since you were a child?",
            followUps: ["What change do you like the most?", "What do you miss?", "What will it look like in ten years?"],
        },
        Expert: {
            question: "Would you rather live in a big city or a small town for the rest of your life?",
            followUps: [
                "How do cost, work and community pull in different directions?",
                "Does remote work change the answer?",
                "What would make you change your mind?",
            ],
        },
    },
    {
        Beginner: {
            question: "Where do you want to travel?",
            followUps: ["Who do you want to go with?", "What do you want to see there?"],
        },
        Intermediate: {
            question: "Tell the story of a trip you remember well.",
            followUps: ["What went wrong, or better than expected?", "What did you learn about the place?", "Would you go back?"],
        },
        Expert: {
            question: "Does tourism do more good or harm to the places people visit?",
            followUps: [
                "Give a specific place as an example.",
                "What responsibility do travelers have?",
                "Should popular cities limit the number of visitors?",
            ],
        },
    },
    {
        Beginner: {
            question: "What is your job, or what job do you want?",
            followUps: ["What do you do every day?", "Do you like it? Why?"],
        },
        Intermediate: {
            question: "What are your career goals for the next five years?",
            followUps: ["What have you already done to get there?", "What could get in the way?", "Who has helped you so far?"],
        },
        Expert: {
            question: "Is it better to follow your passion or to choose a stable career?",
            followUps: [
                "Use your own experience or someone you know.",
                "How does money change the answer?",
                "What advice would you give a sixteen-year-old?",
            ],
        },
    },
    {
        Beginner: {
            question: "How do you use your phone every day?",
            followUps: ["What is your favorite app?", "How many hours do you use it?"],
        },
        Intermediate: {
            question: "Describe a day without your phone. What would be different?",
            followUps: ["What would be harder?", "What would be better?", "Have you ever tried it?"],
        },
        Expert: {
            question: "Is technology bringing people closer together or pushing them apart?",
            followUps: [
                "Compare how you talk to friends now and ten years ago.",
                "Should schools ban phones?",
                "Where should the line be between useful and harmful?",
            ],
        },
    },
    {
        Beginner: {
            question: "Describe your best friend.",
            followUps: ["How did you meet?", "What do you do together?"],
        },
        Intermediate: {
            question: "What makes someone a good friend?",
            followUps: ["Tell a story about a time a friend helped you.", "Have you ever lost a friend? What happened?", "How do you make new friends as an adult?"],
        },
        Expert: {
            question: "Can you be real friends with someone whose values are very different from yours?",
            followUps: [
                "Where is your limit?",
                "Do online friendships count as much as in-person ones?",
                "How has social media changed friendship?",
            ],
        },
    },
    {
        Beginner: {
            question: "What is your favorite movie or show?",
            followUps: ["Who is your favorite character?", "When did you watch it?"],
        },
        Intermediate: {
            question: "Talk about a movie or book you recently enjoyed. Would you recommend it?",
            followUps: ["Describe the story without giving away the ending.", "Which part stayed with you?", "Who would not like it, and why?"],
        },
        Expert: {
            question: "Should stories be judged by their art alone, or also by the message they send?",
            followUps: [
                "Use a movie or book as an example.",
                "Can you separate the work from the person who made it?",
                "Do stories have a duty to reflect the real world?",
            ],
        },
    },
    {
        Beginner: {
            question: "Why are you learning this language?",
            followUps: ["When do you study?", "What is easy, and what is hard?"],
        },
        Intermediate: {
            question: "Describe the best teacher you ever had.",
            followUps: ["What did they do differently?", "What did they teach you, besides the subject?", "How do you learn best today?"],
        },
        Expert: {
            question: "Will AI make learning languages unnecessary?",
            followUps: [
                "What does a translation app miss in a real conversation?",
                "How should schools change because of AI?",
                "Argue the side you disagree with.",
            ],
        },
    },
    {
        Beginner: {
            question: "What did you do yesterday?",
            followUps: ["What was the best part of your day?", "What will you do tomorrow?"],
        },
        Intermediate: {
            question: "Describe a challenge you overcame and what you learned from it.",
            followUps: ["How did you feel at the start?", "Who or what helped you?", "What would you do differently now?"],
        },
        Expert: {
            question: "Is failure necessary for success?",
            followUps: [
                "Tell a story where failing helped you, or held you back.",
                "Do schools and workplaces punish failure too much?",
                "When is it smart to give up?",
            ],
        },
    },
];

// Days since 1970 in UTC, so everyone gets the same topic on the same day.
const dayNumber = (date: Date) => Math.floor(date.getTime() / 86_400_000);

export const getDailyPrompt = (level: ProficiencyLevel, date = new Date()): DailyPrompt =>
    TOPICS[dayNumber(date) % TOPICS.length][level];
