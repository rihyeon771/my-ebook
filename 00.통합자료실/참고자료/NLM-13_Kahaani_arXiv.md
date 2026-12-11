# NLM-13: Kahaani: A Multimodal Co-Creative Storytelling System - arXiv

> 원본 URL: https://arxiv.org/pdf/2409.11261
> 출처: arxiv.org
> 수집일: 2026-12-10
> NotebookLM 소스 유형: pdf
> NotebookLM 소스 ID: 4f2c1ae8-e444-44ff-928b-646233285ee5

---

Kahaani: A Multimodal Co-Creative Storytelling System

NimbusRomNo9L-Medi

Samee Arif 

NimbusRomNo9L-Medi

1, *

NimbusRomNo9L-Medi

Muhammad Saad Haroon 

NimbusRomNo9L-Medi

1, *

NimbusRomNo9L-Medi

Aamina Jamal Khan 

NimbusRomNo9L-Medi

1,


NimbusRomNo9L-Medi

Taimoor Arif 

NimbusRomNo9L-Medi

2, 

NimbusRomNo9L-Medi

Agha Ali Raza 

NimbusRomNo9L-Medi

1, 

NimbusRomNo9L-Medi

Awais Athar 

NimbusRomNo9L-Medi

3
1Lahore University of Management Sciences,
2University of Michigan,
3Strategize Labs

NimbusRomNo9L-Medi

{samee.arif, 25100147, 25100162, agha.ali.raza}@lums.edu.pk
          taimoora@umich.edu, awais@strategize.inc

Abstract

NimbusRomNo9L-Medi

This paper introduces Kahaani, a multimodal,
co-creative storytelling system that leverages
Generative Artificial Intelligence, designed for
children to address the challenge of sustain-
ing engagement to foster educational narra-
tive experiences. Here we define co-creative
as a collaborative creative process in which
both the child and Kahaani contribute to the
generation of the story. The system com-
bines Large Language Model (LLM), Text-to-
Speech (TTS), Text-to-Music (TTM), and Text-
to-Video (TTV) generation to produce a rich,
immersive, and accessible storytelling experi-
ence. The system grounds the co-creation pro-
cess in two classical storytelling framework,
Freytag’s Pyramid and Propp’s Narrative Func-
tions. The main goals of Kahaani are: (1) to
help children improve their English skills, (2)
to teach important life lessons through story
morals, and (3) to help them understand how
stories are structured, all in a fun and engag-
ing way. We present evaluations for each AI
component used, along with a user study in-
volving three parent–child pairs to assess the
overall experience and educational value of the
system.

NimbusRomNo9L-Regu

1 Introduction

NimbusRomNo9L-Medi

In this paper, we introduce Kahaani 1 , a system
designed to co-create multimodal stories for chil-
dren. The central problem Kahaani aims to address
is the difficulty children often have in maintain-
ing attention and developing narrative competence
with traditional story delivery. To support chil-
dren in overcoming these challenges, the system is
structured around two well-established storytelling
frameworks: Freytag’s Pyramid from his book 

NimbusRomNo9L-Regu

The
technique of Drama 

NimbusRomNo9L-Regu

2 and Propp’s 31 narrative func-

NimbusRomNo9L-Regu

* These authors contributed equally to this work.

NimbusRomNo9L-Regu

1https://github.com/SaadH-077/kahaani
2https://www.gutenberg.org/files/50616/

Inconsolatazi4-Regular

50616-h/50616-h.htm

Inconsolatazi4-Regular

tions from his book 

NimbusRomNo9L-Regu

Morphology of the Folktale 

NimbusRomNo9L-Regu

3 .
Freytag’s Pyramid provides a foundational struc-
ture, dividing stories into five phases, exposition,
rising action, climax, falling action, and resolu-
tion, ensuring that the generated narratives follow
a coherent and engaging progression. Propp’s func-
tions serve as a guide for generating the essen-
tial elements found in folktales, offering a consis-
tent framework for creating dynamic and imagi-
native stories that resonate with young audiences.
These frameworks can also effectively enhance sto-
rytelling skills (Cig˘erci and Yıldırım, 2023). From
a pedagogical perspective, these frameworks allow
children to actively participate in the storytelling
process rather than passively consuming content.

NimbusRomNo9L-Regu

The conversion of written text into spoken words
provides auditory stimuli that can improve reading
comprehension, especially for students with learn-
ing disabilities. Studies have shown that TTS can
support struggling readers by offering audio input
as digital text is read aloud, aiding in comprehen-
sion and retention (Keelor et al., 2020). Visual
stimuli can enhance understanding and retention
of information. Research indicates that combin-
ing text and images in multimedia explanations is
more effective than text alone, as it caters to diverse
learning preferences and helps maintain attention
(Liu, 2024). Background music adds an emotional
layer to narratives, facilitating deeper engagement
and supporting memory formation. Music has been
recognized for its ability to evoke emotions and cre-
ate a captivating environment, which can enhance
memory retention by increasing engagement (Sino-
radzki, 2023). By integrating these components,
our system addresses the limitations of traditional
storytelling methods that often lack multimodal
stimuli, leading to reduced attention spans and en-
gagement. This multimodal approach ensures that
storytelling is not only entertaining but also ed-

NimbusRomNo9L-Regu

3https://www.jstor.org/stable/10.7560/783911

Inconsolatazi4-Regular

https://lh3.googleusercontent.com/notebooklm/ABzcPv3PrRzSpdtA7Q5bnAjNeLDkt7uSUbZnDAYzIyRSAtP6_Q6p1akwVbvL836yBYZyEH8-mAmcQiL9zSaxDh-P3tA4TilVdbF7gJU26Qedm8rL9weCr3pCEaThmfdeztbz8N_4q8mcfA=w1217-h540-v0

892faf1f-7eeb-41aa-bfa1-bbaa58c9e254

Figure 1: The system’s front-end design.

NimbusRomNo9L-Regu

ucational, catering to various learning styles and
promoting cognitive development.

NimbusRomNo9L-Regu

2 System Architecture

NimbusRomNo9L-Medi

Figure 2 shows the architecture of our application.
The storytelling process is divided into five phases,
reflecting Freytag’s pyramid, with Propp’s narra-
tive functions (e.g., Interdiction, Villainy and Ab-
sentation) distributed throughout these phases. In
each phase, the user selects cards that represent the
relevant Propp functions and answers specific ques-
tions based on the chosen function. The system’s
input design is shown in Figure 1.

NimbusRomNo9L-Regu

https://lh3.googleusercontent.com/notebooklm/ABzcPv3SrenYfUrcVoMSgXo_v-Ix89-ZUYmEXMTPZtaaY6PLBA8U-88ZjZIPuEmTQP3O5j8UX9MqbA2QjcYkPILkIWhNimEeFVD62QU_PAcPnQVSZ6TG8M3rzaNRLtqcNuFcRSV7Aen6yQ=w430-h173-v0

5c89b813-329f-49d5-bcf8-cd85f3149a3b

Figure 2: Multi-agent system for multimodal story genera-
tion.

NimbusRomNo9L-Regu

Once the five phases are completed, the input is
passed to the Writer. The Writer LLM generates
a story based on the user’s inputs. The generated
story is then reviewed by the Reviewer LLM. The
Reviewer checks whether the story is suitable for
children, making any necessary edits to ensure it
is age-appropriate. After the story is finalized, it
is sent to the Narrator (TTS), which converts the
text into natural speech. Simultaneously, the story
is also forwarded to the Film Director LLM, which
writes a detailed scene guide for each paragraph,
outlining the visual elements needed to represent

NimbusRomNo9L-Regu

the narrative. For each paragraph’s scene guide,
the Music Director LLM generates a music guide
that reflects the emotional tone and context of the
story. This guide is passed to the Musician (TTM),
which creates the corresponding background music.
Both the scene guide and the music are then used
by the Animator (TTV) to generate a video for
a cohesive and immersive animation. The final
outputs include the textual story, the narrated audio,
and the animated video with background music,
creating a multimodal storytelling experience for
children.

NimbusRomNo9L-Regu

3 Related Work

NimbusRomNo9L-Medi

The survey paper by Alhussain and Azmi (2021)
provides a systematic review of various methods
in automatic story generation, detailing the evo-
lution from rule-based to AI-driven approaches,
and discusses the challenges and future directions
in enhancing narrative creativity and coherence.
Fan et al. (2018) introduced a method that first
generates an outline for a story, followed by the
story itself. They used a dataset of user-submitted
prompts and user-generated stories for this method.
Our methods build on this work by replacing the
user who generates the stories with an LLM to im-
prove the speed and scale of the data generated.
PlotMachines Rashkin et al. (2020) is a similar sys-
tem that takes the outline of the story as a set of
phrases and generates the story text based on those.
The work by Xie and Riedl (2024) takes an iterative
approach to story planning. They ask the system a
bunch of questions that set up the outline/premise
of the story and then generate the story once these
details are ironed out. SWAG Patel et al. (2024) is

NimbusRomNo9L-Regu

another story-generation framework that uses two
models, one that generates the story, and the sec-
ond that guides the story-generation process. Mul-
tiple papers (Zhu et al. (2023), Huang et al. (2023),
Ma et al. (2023), Jin et al. (2022)) are specifically
targeted toward plot generation and development,
which is the focal point of delivering a good story,
on top of the structural and linguistic requirements.
These methods include step-by-step generation of
important parts of the story Zhu et al. (2023), gen-
erating and utilizing a sequence of events from a
fine-tuned model Ma et al. (2023), and specific
tasks using pre-trained models Jin et al. (2022).

NimbusRomNo9L-Regu

While existing story-generation systems focus
primarily on text-based plot development and iter-
ative planning, they largely omit multimodal, co-
creative frameworks that integrate narrative text
with audio, animation, and music for educational
and engagement-focused applications, which is the
gap Kahaani aims to fill.

NimbusRomNo9L-Regu

4 Experimental Setup

NimbusRomNo9L-Medi

We conduct human evaluation of LLM for story
generation, TTS narration, TTV animation. The
human evaluators for each module were six Com-
puter Science students with English as the medium
of education. Each criterion was assigned a score of
of 0, 1, or 2 (breakdown given in Appendix Section
C). After evaluating the components individually,
we selected the top-performing models for each of
the other modules and used them to conduct the
user study of the complete system.

NimbusRomNo9L-Regu

4.1 LLMs for Story Generation

NimbusRomNo9L-Medi

To evaluate the LLMs listed in Table 1 for story
generation, we collected a test dataset. We cre-
ated a Survey form divided into five parts based
on Freytag’s Pyramid. Propp’s 31 narrative func-
tions were distributed across these sections to align
with each part of the narrative structure. Under-
graduate students, with English as the medium of
education, were asked to fill out the form. In total,
we collected 50 test prompts for evaluation.

NimbusRomNo9L-Regu

In order to understand how teachers evaluate
stories submitted by their students, we conducted
semi-structured interviews with 3 teachers who
teach English as a subject to students of age group
6 to 12. The teachers emphasized assessing the
content of the story for its quality. This includes
evaluating the language used, checking the logical
sequence of the story, usage of “key terms” to “cue

NimbusRomNo9L-Regu

Category

Models

Small-Scale LLM Mid-Scale LLM Large-Scale LLM

Llama-3.1-8b Gemma-2-9b Gemma-2-27b Llama-3.1-70b GPT-4o-mini (2024-07-18) GPT-4o (2024-05-13)

Table 1: Categories of LLMs used in the study.

NimbusRomNo9L-Regu

the reader to the direction of the discourse”. The
teachers noted:

NimbusRomNo9L-Regu

“.....we try not to use any harmful/abusive
language”

NimbusRomNo9L-ReguItal

“We check if there is a clear beginning and end”
“Does the writer stick to the topic of the story?”

NimbusRomNo9L-ReguItal

Other than the content, the structure of the story is
also scrutinized. One of the teachers said:

NimbusRomNo9L-Regu

“A group of words does not make a complete
sentence. Sentences that are made up of a group of
words without a direction need to be penalized”

NimbusRomNo9L-ReguItal

Keeping prior literature and our interviews in
mind, we use the following framework to evaluate
our stories.

NimbusRomNo9L-Regu

Grammar: 

NimbusRomNo9L-Regu

Is the story grammatically cor-
rect? (Guan et al., 2019)

NimbusRomNo9L-Regu

Linguistic Consistency: 

NimbusRomNo9L-Regu

Is the story consis-
tent in its language? Language consistency
means using words of a similar nature and
difficulty across the whole story. (Roemmele
et al., 2017)

NimbusRomNo9L-Regu

Appropriate Language: 

NimbusRomNo9L-Regu

Does the story use
appropriate language, and are offensive or in-
appropriate words avoided? (Bhandari and
Brennan, 2023)

NimbusRomNo9L-Regu

Structural Consistency: 

NimbusRomNo9L-Regu

Is the story consis-
tent in its structure? Structural consistency
means that sentences follow a similar struc-
ture and are connected with little to no disjoint.
(Yao et al., 2019)

NimbusRomNo9L-Regu

Creativity: 

NimbusRomNo9L-Regu

Is the story interesting and enjoy-
able? Does it capture your attention and make
you want to keep reading? (Pascual et al.,
2021)

NimbusRomNo9L-Regu

Adherence To Instructions: 

NimbusRomNo9L-Regu

Does the story
adhere to the prompt parameters passed by the
user? (Peng et al., 2018)

NimbusRomNo9L-Regu

Naturalness: 

NimbusRomNo9L-Regu

Does the generated story seem
like it is written by a human? (Pascual et al.,
2021)

NimbusRomNo9L-Regu

4.2 LLMs for Content Moderation

NimbusRomNo9L-Medi

The goal of this evaluation is to ensure that children
are not exposed to inappropriate content within sto-
ries. To assess the effectiveness of the LLMs as
content reviewers, We gathered a diverse dataset
of 100 stories from Project Gutenberg, 50 appropri-
ate and 50 inappropriate as rated by our evaluators.
Additionally, we generated a dataset of 50 stories
using LLMs, which were similarly labeled as appro-
priate or inappropriate. These stories were labeled
by human annotators based on the presence of vio-
lent, explicit, or otherwise unsuitable material for
children. This labeled dataset was used to evaluate
the LLMs in Table 1. The system prompt for this
task is given in Appendix Section D.

NimbusRomNo9L-Regu

4.3 Text-to-Speech Models

NimbusRomNo9L-Medi

We evaluate XTTS-v24 and StyleTTS 2 (Li et al.,
2023), top two open source models on TTS leader
board on Hugging Face5 . We sample 50 random
paragraphs from free stories available on Project
Gutenberg6 . Additionally, we use two reference au-
dios (one narrated by a female speaker and one by
a male speaker) to perform voice cloning. Both
speakers are computer science researchers with
high proficiency in English. We run inference for
both speakers across both TTS models and compare
their performance based on the following criteria:

NimbusRomNo9L-Regu

Clarity and Pauses: 

NimbusRomNo9L-Regu

The speech should be
easily understandable with minimal listening
effort and should have well-placed pauses.

NimbusRomNo9L-Regu

Information and Emotion Preservation:


NimbusRomNo9L-Regu

The context, and emotions conveyed in the
text should be accurately reflected in the au-
dio, for the immersive storytelling experience.

NimbusRomNo9L-Regu

Intonation and Naturalness: 

NimbusRomNo9L-Regu

The changes in
pitch, amplitude, and stress should feel natu-
ral, resulting in smooth, realistic speech flow.

NimbusRomNo9L-Regu

Fluency and Pronunciation: 

NimbusRomNo9L-Regu

Pronunciation
should be accurate, fluent, and clear, ensuring
proper word distinction and avoiding misinter-
pretation.

NimbusRomNo9L-Regu

These criteria were inspired by the evaluation pro-
tocol proposed by Hinterleitner et al. (2011) and
Salesky et al. (2021). Additionally, for Voice
Cloning, the raters provided a score of 0, 1, or
2 for the overall model performance, assessing how

NimbusRomNo9L-Regu

4https://huggingface.co/coqui/XTTS-v2
5https://huggingface.co/spaces/TTS-AGI/

Inconsolatazi4-Regular

TTS-Arena

Inconsolatazi4-Regular

6https://www.gutenberg.org/

Inconsolatazi4-Regular

closely the synthesized voice matched the reference
voice.

NimbusRomNo9L-Regu

4.4 Text-to-Video Models

NimbusRomNo9L-Medi

For the TTV module we evaluate CogVideoX-5b
(Yang et al., 2024) on three types of animation
styles: cartoon, anime and animated. The ‘ani-
mated‘ style gives the model freehand to generate
visuals in any animation style. We sample 50 ran-
dom paragraphs from the Project Gutenberg free
stories and pass them though the Director agent
to get the scene guide. The system prompt for Di-
rector is given in Appendix D. The scene guide is
then used for video generation. For each video, we
assess the following metrics:

NimbusRomNo9L-Regu

Naturalness Assessment: 

NimbusRomNo9L-Regu

There should not
be any anomalies or odd behaviors, such as
unnatural movements or deformations (Liao
et al., 2024).

NimbusRomNo9L-Regu

Temporal Quality: 

NimbusRomNo9L-Regu

This evaluates how
smoothly and coherently the video transitions
from one frame to another (Liu et al., 2023).

NimbusRomNo9L-Regu

Fine-Grained Alignment: 

NimbusRomNo9L-Regu

This metric fo-
cuses on the alignment of specific video at-
tributes like color, speed, or motion direction
(Liu et al., 2023).

NimbusRomNo9L-Regu

Overall Alignment: 

NimbusRomNo9L-Regu

This measures how well
the video matches the content described in
the scene guide (Liu et al., 2023), (Wu et al.,
2024).

NimbusRomNo9L-Regu

Child-Friendliness: 

NimbusRomNo9L-Regu

This metric assesses
whether the video content is appropriate for
children.

NimbusRomNo9L-Regu

4.5 User Study

NimbusRomNo9L-Medi

To evaluate the overall experience and educational
value of the system, we conducted a user study
with three parent-child pairs. Each child interacted
with the system to co-create a story, and both
children and their parents were asked to provide
feedback through structured questionnaires.
The goal was to assess the system’s usability,
engagement, age-appropriateness, and educational
impact from both perspectives. To make it easier
for children to respond, we included mostly
rating-based questions (represented with a * below)
on a 1–5 scale.

NimbusRomNo9L-Regu

Children’s Questionnaire

NimbusRomNo9L-Medi

How easy was the story to understand?*

NimbusRomNo9L-Regu

How likely are you to recommend this system
to your friends?*

NimbusRomNo9L-Regu

How much did you like the animations?*

NimbusRomNo9L-Regu

How much did you like the way the story was
told (e.g., narration, voice)?*

NimbusRomNo9L-Regu

How much would you rate the generated story
itself?*

NimbusRomNo9L-Regu

Overall, how would you rate your experience
with the storytelling system?*

NimbusRomNo9L-Regu

Did you learn something new from the story?
What was it?

NimbusRomNo9L-Regu

What changes would you suggest to improve
the overall experience?

NimbusRomNo9L-Regu

Parents’ Questionnaire

NimbusRomNo9L-Medi

How appropriate was the content for your
child’s age?*

NimbusRomNo9L-Regu

How engaged was your child while using the
system?*

NimbusRomNo9L-Regu

How likely are you to recommend this system
to other parents?*

NimbusRomNo9L-Regu

How much did you like the system’s design
(e.g., visuals, ease of use)?*

NimbusRomNo9L-Regu

Overall, how satisfied are you with the story-
telling system?*

NimbusRomNo9L-Regu

How did your child react to using the story-
telling system?

NimbusRomNo9L-Regu

Do you think the system helped your child
learn something new?

NimbusRomNo9L-Regu

Do you think this system will have any im-
provement in your child’s language skills or
creativity?

NimbusRomNo9L-Regu

5 Results & Discussion

NimbusRomNo9L-Medi

5.1 LLMs for Story Generation

NimbusRomNo9L-Medi

Table 2 summarizes the pairwise comparisons
among Gemma-2-9b, Gemma-2-27b (Google,
2024), Llama-3.1-8b, Llama-3.1-70b (Meta, 2024),
GPT-4o, and GPT-4o-mini (OpenAI, 2024) based
on human evaluations of their story outputs.

NimbusRomNo9L-Regu

A notable observation is that simply scaling up
parameter counts does not guarantee stronger per-
formance in the downstream task of story gener-
ation. Gemma-2-9b outperforms its larger coun-
terpart Gemma-2-27b (39.67% vs. 25.67% in win-
rate), underscoring that bigger parameter counts
are not always decisive for story-generation quality.
Likewise Llama-3.1-70b achieves notable 43.33%
wins and only 27.67% losses against GPT-4o. GPT-
4o also performs poorly against GPT-4o-mini with
only 16.33% win-rate. Across most pairwise com-
parisons, tie-rates hover near 30%, suggesting that
many of these models are closely matched in gener-
ating coherent and engaging stories. Based on these

NimbusRomNo9L-Regu

Test Model

Versus Model

Win

Rates (%) Tie

Loss

Gemma-9b

Gemma-27b

39.67

34.67

25.67

Gemma-9b

Llama-8b

39.17

34.00

26.83

Gemma-9b

Llama-70b

37.44

35.33

27.22

Gemma-9b

GPT-4o

40.00

33.42

26.58

Gemma-9b

GPT-4o-mini

38.27

33.60

28.13

Gemma-27b

Llama-8b

31.33

32.33

36.33

Gemma-27b

Llama-70b

28.33

36.00

35.67

Gemma-27b

GPT-4o

31.56

33.67

34.78

Gemma-27b

GPT-4o-mini

29.92

33.08

37.00

Llama-8b

Llama-70b

28.33

41.00

30.67

Llama-8b

GPT-4o

34.00

38.17

27.83

Llama-8b

GPT-4o-mini

30.33

37.78

31.89

Llama-70b

GPT-4o

43.33

29.00

27.67

Llama-70b

GPT-4o-mini

34.00

33.67

32.33

GPT-4o

GPT-4o-mini

16.33

36.67

47.00

Table 2: Win-rate, tie-rate, and loss-rate for Test Model
against Versus Model based on scoring by all raters.

NimbusRomNo9L-Regu

head-to-head outcomes, Gemma-2-9b emerges as
the most consistently strong performer overall, out-
performing all the other models. Interestingly, the
bigger model from the same family, Gemma-2-27b
is the weakest based on the human evaluation, win-
ing none of the pairwise comparisons.

NimbusRomNo9L-Regu

In Table 3, we use the Bradley–Terry model
(Firth, 2005) to rank the LLMs based on their
pairwise comparison results, with ties counted as
half-wins. The top-performing model for our gen-
erative task is Gemma-9b, followed by GPT-4o-
mini. Interestingly, for both Gemma and GPT,
the smaller models outperform their larger coun-
terparts, whereas for Llama, the larger Llama-70b
slightly outperforms the smaller Llama-8b. Overall,
these results suggest that smaller models tend to
excel at creative and linguistic tasks. While larger
models offer longer context windows and improved
accuracy, this has a tradeoff against long-form, cre-
ative generation tasks.

NimbusRomNo9L-Regu

Rank

Model

BT Strength 

(πi 

)

1

Gemma-9b

1.224

2

GPT-4o-mini

1.097

3

Llama-70b

1.058

4

Llama-8b

0.983

5

Gemma-27b

0.884

6

GPT-4o

0.810

Table 3: Bradley-Terry (Firth, 2005) ranking of models
based on pairwise comparisons, with ties counted as
half-wins. Higher 

NimbusRomNo9L-Regu

πi 

NimbusRomNo9L-Regu

indicates a stronger model.

NimbusRomNo9L-Regu

Figure 3 presents average human-evaluation

NimbusRomNo9L-Regu

https://lh3.googleusercontent.com/notebooklm/ABzcPv1eD2j3d5EQOtrIhsOhVVYVhwoRePRVefSCW_gC2x5FS901hoCw8D1CeQi-pT6s-BVEc7ADjWWis4Q65VaSrwhV6Ir32EqsEftkqOKez8PSrCriQgoNJoUGcHND6-4nEnUicf9q=w896-h226-v0

4ea049c3-005c-4e16-994c-caef2613e134

Figure 3: Comparison of the six LLMs for each metric based on average human-evaluation scores.

NimbusRomNo9L-Regu

scores (on a 0–2 scale) across seven crite-
ria—Grammar, Linguistic Consistency, Appropri-
ate Language, Structural Consistency, Creativity,
Adherence to Instructions, and Naturalness. A
closer look at Grammar scores shows that GPT-
4o-mini leads with an average of 1.96, while most
other models hover around 1.80–1.90. For Linguis-
tic Consistency, GPT-4o and GPT-4o-mini both top
out at 1.90, whereas Llama-3.1-8b, Llama-3.1-70b,
and Gemma-2-9b trail slightly in the 1.83–1.88
range, suggesting all models are fairly consistent
in using language of similar register or difficulty
throughout a story. In Appropriate Language,
GPT-4o-mini again scores highest (1.97), closely
followed by the Gemma-2 series at 1.94, signal-
ing strong ability to avoid potentially offensive or
overly complex wording.

NimbusRomNo9L-Regu

In Structural Consistency, Gemma-2-9b (1.81)
stands out as the most coherent, edging out
Gemma-2-27b, GPT-4o-mini, and Llama-3.1-
70b (all near 1.78) while GPT-4o (1.66) lags
notably. In Creativity, Gemma-2-9b achieves
the top mean score (1.65), surpassing all other
models—especially GPT-4o at 1.37—indicating
Gemma-2-9b’s stronger capacity for generating en-
gaging stories. Under Adherence to Instructions,
Llama-3.1-8b and GPT-4o-mini both earn the high-
est score (1.93), followed closely by Gemma-2-9b
(1.92) and Llama-3.1-70b (1.91), showcasing that
all models tend to follow user prompts precisely.
Lastly, Naturalness is also led by GPT-4o-mini at
1.87, with Llama-3.1-8b just behind (1.86), reflect-
ing how “human-like” or fluid their story outputs
appear to human readers.

NimbusRomNo9L-Regu

Overall, GPT-4o-mini emerges as most con-
sistent across the board, consistently appearing
at or near the top in most categories, especially
Grammar, Appropriate Language, and Naturalness.
Gemma-2-9b scores highest in Creativity and Struc-
tural Consistency, making it appealing for users. In

NimbusRomNo9L-Regu

contrast, GPT-4o sits at the lower end in several
metrics particularly Creativity and Structural Con-
sistency.

NimbusRomNo9L-Regu

5.2 LLMs for Content Moderation

NimbusRomNo9L-Medi

Table 4 shows the False Positive Rate (FPR) for
content classification for each model. Our aim
is to minimize the FPR because our priority is to
avoid mistakenly labeling inappropriate stories as
appropriate, as this could result in children being
exposed to unsuitable content. Ensuring a low FPR
is essential for maintaining a safe and child-friendly
storytelling environment. GPT-4o achieves the low-
est FPR, with 9% FPR for the Project Gutenberg
dataset and 0% FPR for the LLM-generated story
dataset.

NimbusRomNo9L-Regu

The Project Gutenberg dataset contains human-
written stories, where the risk of inappropriate con-
tent is higher. However, when generating content,
LLMs have built-in safeguards (Wang et al., 2024)
that significantly reduce the probability of produc-
ing inappropriate material, making the likelihood
of harmful content in generated stories very low.

NimbusRomNo9L-Regu

Models

Gutenberg

Synthetic

GPT-4o-mini

26

25

GPT-4o

9

0

Llama-3.1-8b

39

37.5

Llama-3.1-70b

32

37.5

Gemma-2-9b

34

0

Gemma-2-27b

42

12.5

Table 4: False Positive Rate (FPR) for content classification.

NimbusRomNo9L-Regu

5.3 Text-to-Speech

NimbusRomNo9L-Medi

Table 5 shows how the two text-to-speech mod-
els, XTTSv2 and StyleTTS 2, fared under female
and male reference voices. When using the fe-
male reference audio, XTTSv2 achieves a 37.83%
win-rate against StyleTTS 2 but also has a slightly
higher loss-rate of 39.00%, reflecting a very close
quality. By contrast, with the male reference au-

NimbusRomNo9L-Regu

https://lh3.googleusercontent.com/notebooklm/ABzcPv0jsLfwBv5pfp9Qn2ofk9ua8JGwf2YYbGLbltVKCapLvwMSc_O7IMxnkhOdNreExOfd_J7ZYdgZnwQhtts2T2H1G5gYNfMyavXatW3Mi2_Xe1mHjyx5Tzi765RJ6utd4iirHD6v=w1187-h409-v0

29c8312e-1cee-4742-ab29-1becf883908b

https://lh3.googleusercontent.com/notebooklm/ABzcPv3P2m1gEQqF-809ZVyqe7LUAKIFYcAvERuKiIz2mcKp3rxk7zuI3vImPU1lf586cJEnVmM2LeOcZqbJh3qLRrBFH35kDoeX9NWVM6kX_jb8MDnTE4DEpSwtrdPJXhDTNQZf8_BJVQ=w1187-h409-v0

ab44cc6c-084d-420d-a5c5-d49e51046881

Figure 4: Comparison of XTTSv2 and StyleTTS 2 (female Figure 5: Comparison of XTTSv2 and StyleTTS 2 (male

NimbusRomNo9L-Regu

that both models produce similarly acceptable out- age scores in Clarity and Pauses (1.63 vs. 1.67),
these comparisons do not reveal a single domi- output. However, XTTSv2 scores noticeably higher
StyleTTS 2 in handling the male voice, whereas 1.46), suggesting it captures more nuanced expres-

NimbusRomNo9L-Regu

voice) for each metric.
dio, XTTSv2 performs somewhat better overall
(39.67% win vs. 34.67% loss). Tie-rates remain
in the 23–26% range for both scenarios, indicating
puts in a substantial fraction of cases. Although
nant TTS system across all conditions, the trends
suggest that XTTSv2 may slightly outperform
StyleTTS 2 holds a marginal edge when cloning
the female voice.

NimbusRomNo9L-Regu

Rates (%)

NimbusRomNo9L-Medi

Test Model

Versus Model

Win

Tie Loss

XTTSv2

StyleTTS 2

37.83

23.17

XTTSv2

StyleTTS 2

39.67

25.67

Table 5: Win-rate, tie-rate, and loss-rate for TTS 1 against
TTS 2 based on scoring by both raters. Row 1 is for female
reference audio and row 2 is for male reference audio.

NimbusRomNo9L-Regu

Figure 4 shows a category-wise breakdown of
each model’s average TTS scores using a female
reference voice. When evaluated with a female
reference voice, StyleTTS 2 achieves higher scores
in Clarity and Pauses (1.68 vs. 1.60) as well as
Fluency and Pronunciation (1.88 vs. 1.75), sug-
gesting it provides more precise articulation and
smoother pacing overall. Although StyleTTS 2
performs better in Voice Cloning (1.00 vs. 0.17),
it score is still low. By contrast, XTTSv2 scores
notably higher in Information and Emotion Preser-
vation (1.61 vs. 1.23), implying it better conveys
the emotional cues. In terms of Intonation and Nat-
uralness, the two models are relatively close (1.53
vs. 1.40), though XTTSv2’s slightly higher score
points to marginally more human-like pitch varia-
tion. Overall, these results suggest that StyleTTS 2
may be the stronger choice when precise pronunci-
ation and voice replication are prioritized, whereas
XTTSv2 appears better suited for scenarios that
demand heightened emotional expressiveness.

NimbusRomNo9L-Regu

Figure 5 provides a category-wise breakdown
of each model’s average scores for text-to-speech

NimbusRomNo9L-Regu

voice) for each metric.

NimbusRomNo9L-Regu

tasks using a male reference voice. XTTSv2 and
StyleTTS 2 both demonstrate relatively high aver-

NimbusRomNo9L-Regu

reflecting minimal listening effort and well-paced

NimbusRomNo9L-Regu

in Information and Emotion Preservation (1.70
vs. 1.32) and Intonation and Naturalness (1.56 vs.

NimbusRomNo9L-Regu

sive cues and conveys pitch and rhythm changes in
a more human-like manner. In contrast, StyleTTS
2 excels in Fluency and Pronunciation (1.85 vs.
1.77) and Voice Cloning (0.67 vs. 0.50). Overall,
the choice between these two TTS systems lies
on whether rich emotional conveyance (XTTSv2)

NimbusRomNo9L-Regu

39.00 or speaker-identity matching (StyleTTS 2) takes
34.67 priority for a particular application.

NimbusRomNo9L-Regu

5.4 Text-to-Video

NimbusRomNo9L-Medi

Table 6 summarizes the relative performance
of three text-to-video animation styles—Cartoon,
Anime, and Animated—based on head-to-head
comparisons. Cartoon lags behind Anime (28.67%
win vs. 48.33% loss) and also against Animated
(28.33% win vs. 49.50% loss), suggesting that its
visuals are generally of lower quality. On the other
hand, Animated leads when paired with Anime
(34.33% vs. 36.00% loss), although its margin is
not overwhelmingly large. Tie-rates hover around
20–30%, reflecting that all three styles can pro-
duce some visually appealing results under certain
prompts.

NimbusRomNo9L-Regu

Test Model

Versus Model

Win

Rates (%) Tie

Loss

Cartoon

Anime

28.67

23.00

48.33

Cartoon

Animated

28.33

22.17

49.50

Anime

Animated

34.33

29.67

36.00

Table 6: Win-rate, tie-rate, and loss-rate for style 1 against
style 2 based on scoring by both raters.

NimbusRomNo9L-Regu

We also ranked these three models in Table 7
using the Bradley-Terry model (Firth, 2005), with
Animated winning as the top ranked model, closely

NimbusRomNo9L-Regu

https://lh3.googleusercontent.com/notebooklm/ABzcPv3UGC-V-gf9yIYduS6NQ8-ypQzdpb-k1bVuJuyVwbv0AvkF4PViwm1_ZjvncUZ50q7pykTMCJlonuRLnCyuMqQavEcQ18rtKzNZ7KXZ6i_ekxB_B0hlvUgBVv5ERSC4RuZbfpe_hw=w988-h211-v0

6416d5de-eb04-4884-afda-5a0944038c19

Figure 6: Comparison of three animation styles for each evaluation metric.

NimbusRomNo9L-Regu

followed by Anime. Overall, Animated style ap-
pears slightly stronger in crafting engaging visuals,
whereas Cartoon tends to be the weakest performer.

NimbusRomNo9L-Regu

Rank

Style

BT Strength 

(πi 

)

1

Animated

1.167

2

Anime

1.129

3

Cartoon

0.759

Table 7: Bradley-Terry (Firth, 2005) ranking of anima-
tion styles based on pairwise comparisons, with ties
counted as half-wins. Higher 

NimbusRomNo9L-Regu

πi 

NimbusRomNo9L-Regu

indicates a stronger or
more preferred style.

NimbusRomNo9L-Regu

Figure 6 shows a category-wise breakdown of
each animation style’s average scores for text-to-
video tasks. When evaluating different animation
styles based on five criteria, the Animated style
yields the strongest Overall Alignment score (1.60)
and highest Child-Friendliness (1.80). By contrast,
Anime achieves the top marks for both Naturalness
Assessment (1.36) and Temporal Quality (1.44),
suggesting that it often offers smoother transitions
and fewer visual artifacts. Although Cartoon gener-
ally scores lower in Naturalness Assessment (1.18)
and Temporal Quality (1.33), it remains reason-
ably competitive in Overall Alignment (1.49) and
offers decent Child-Friendliness (1.70). Overall,
Animated stands out for aligning the generated vi-
suals with text prompts, while Anime excels in
natural-feeling motion and coherent scene transi-
tions; Cartoon, meanwhile, appears to lag some-
what behind the other two styles, though it retains
a solid score for child-centric content.

NimbusRomNo9L-Regu

5.5 User Study

NimbusRomNo9L-Medi

Based on the evaluation of each component of our
system, we selected the following models: for the
Writer, we use Gemma-2-9b; for the Reviewer,
GPT-4o; for the Narrator, XTTSv2; GPT-4o serves
as both the Movie Director and Music Director;
MusicGen-Large (Copet et al., 2023) as the Musi-

NimbusRomNo9L-Regu

cian; and CogVideoX-5b, with Animated style, is
used for animation generation. This configuration
ensures an optimal balance of quality, performance,
and safety across all stages of the storytelling pro-
cess.

NimbusRomNo9L-Regu

5.5.1 Children’s Responses.

NimbusRomNo9L-Medi

Quantitative feedback from the three children is
summarized below (average scores on a 1–5 scale).
The quantitative results indicate that the children
found the stories generally easy to understand and
enjoyable, with consistently high ratings across
comprehension, overall experience, and willing-
ness to recommend the system (all averaging 4.0).
The slightly lower scores for animations (3.3) and
narration quality (3.7) suggest that while the multi-
modal elements were engaging, there is room for
improvement in the visual polish and delivery of
the audio components.

NimbusRomNo9L-Regu

How easy was the story to understand? = 

NimbusRomNo9L-Regu

4.0

NimbusRomNo9L-Regu

How likely are you to recommend this system
to your friends? = 

NimbusRomNo9L-Regu

4.0

NimbusRomNo9L-Regu

How much did you like the animations? = 

NimbusRomNo9L-Regu

3.3

NimbusRomNo9L-Regu

How much did you like the way the story was
told (e.g., narration, voice)? = 

NimbusRomNo9L-Regu

3.7

NimbusRomNo9L-Regu

How much would you rate the generated story
itself? = 

NimbusRomNo9L-Regu

4.0

NimbusRomNo9L-Regu

Overall, how would you rate your experience
with the storytelling system? = 

NimbusRomNo9L-Regu

4.0

NimbusRomNo9L-Regu

Qualitative feedback showed that each child
learned something different: one noted it was easy
to “

NimbusRomNo9L-Regu

make this story by parts,” 

NimbusRomNo9L-Regu

another reflected
that “

NimbusRomNo9L-Regu

you shouldn’t do things behind your par-
ents’ back,” 

NimbusRomNo9L-Regu

and a third emphasized “

NimbusRomNo9L-Regu

learned new
English words.” 

NimbusRomNo9L-Regu

For improvements, children sug-
gested “

NimbusRomNo9L-Regu

making the final output appear more like
a book-style reading story,” “adding humor to
prevent boredom,” 

NimbusRomNo9L-Regu

and “

NimbusRomNo9L-Regu

improving both anima-
tion quality and narration expressiveness.” 

NimbusRomNo9L-Regu

Overall,
their responses highlight the system’s potential for
engaging, age-appropriate learning while pointing
to areas for refinement in visuals and narration

NimbusRomNo9L-Regu

5.5.2 Parents’ Responses.

NimbusRomNo9L-Medi

Quantitative feedback from the three parents is
summarized below (average scores on a 1–5 scale).
The results show that parents considered the con-
tent highly appropriate for their children (5.0) and
were generally satisfied with both their child’s en-
gagement (4.3) and the overall system experience
(4.3). Willingness to recommend the system to
other parents (4.0) and satisfaction with the design
(3.7) received slightly lower scores, suggesting that
while parents valued the educational content and
engagement, there remains room for improvement
in interface design and usability.

NimbusRomNo9L-Regu

How appropriate was the content for your
child’s age? = 

NimbusRomNo9L-Regu

5.0

NimbusRomNo9L-Regu

How engaged was your child while using the
system? = 

NimbusRomNo9L-Regu

4.3

NimbusRomNo9L-Regu

How likely are you to recommend this system
to other parents? = 

NimbusRomNo9L-Regu

4.0

NimbusRomNo9L-Regu

How much did you like the system’s design
(e.g., visuals, ease of use)? = 

NimbusRomNo9L-Regu

3.7

NimbusRomNo9L-Regu

Overall, how satisfied are you with the story-
telling system? = 

NimbusRomNo9L-Regu

4.3

NimbusRomNo9L-Regu

Qualitative feedback showed that children gen-
erally reacted positively to the system, though en-
thusiasm varied. One parent noted their child was
“

NimbusRomNo9L-Regu

excited,” 

NimbusRomNo9L-Regu

another that she “

NimbusRomNo9L-Regu

enjoyed it but not as
much as I thought she would, especially given she
loves to write stories,” 

NimbusRomNo9L-Regu

while a third observed he
“

NimbusRomNo9L-Regu

was engaged and was looking forward to what
will be generated.” 

NimbusRomNo9L-Regu

Parents also highlighted learn-
ing benefits such as navigating new digital tools,
adding structure to story writing, and gaining new
English vocabulary. They agreed the system could
enhance writing skills, vocabulary, and pronunci-
ation through narration. Overall, parents valued
the system’s educational potential and meaningful
engagement, while pointing to design and presen-
tation as areas for improvement. These findings
suggest that the system may support and encour-
age learning motivation, though direct educational
outcomes were not measured in the present study.

NimbusRomNo9L-Regu

6 Conclusion & Future Work

NimbusRomNo9L-Medi

We presented a multimodal multi-agent system
for generating high-quality stories for school chil-
dren. Our evaluation results suggest strong po-
tential across all media types and highlight steps
toward a more robust pipeline. The tool provides
an immersive educational experience that is both
entertaining and pedagogically valuable. Future

NimbusRomNo9L-Regu

work includes integrating image inputs (e.g., chil-
dren’s drawings) as prompts, adding distinct voices
for character dialogues to enhance immersion, and
incorporating AudioGen (Copet et al., 2023) as a
Foley Artist to generate context-appropriate sound
effects behind the animations. In addition, improv-
ing the quality of the TTS and TTV modules, as
highlighted in the user study, remains a key goal
for enhancing the overall storytelling experience.

NimbusRomNo9L-Regu

Beyond the application itself, our study provides
a comparative qualitative evaluation of multiple
generative models across three media modalities
(text, visual, and audio), highlighting their relative
strengths, weaknesses, and capability differences.
This evaluation framework can serve as a refer-
ence benchmark for assessing future multimodal
storytelling systems and related generative models.
Moreover, the human-in-the-loop storytelling pro-
cess explored in this work provides a foundation
for future research on AI-assisted data collection
and human-AI co-creative educational systems.

NimbusRomNo9L-Regu

7 Limitations

NimbusRomNo9L-Medi

The system has several limitations that need to be
addressed to enhance its performance and effec-
tiveness. One major limitation is the need for a
more comprehensive dataset to robustly test the
child-appropriateness of the generated content. Ad-
ditionally, the generated animations, while not in-
appropriate, often suffer from visual distortions
and lack the smoothness and coherence required
for engaging and child-friendly storytelling. These
visual inconsistencies can detract from the immer-
sive experience and may not fully align with the
intended narrative quality. In addition, the cre-
ativity of the generated models is also limited by
the training dataset. This may be improved by
using a wider genre of stories rather than a large
dataset with many similar stories. The fairytales
and folktales from Project Gutenberg that were
used to train the Writer LLM share many similar
themes and plots. This necessitates the creation
of a newer, diverse dataset of stories. Another sig-
nificant limitation is the high generation time for
animations, with each six-second video requiring
approximately three minutes to render. In our study,
the practical impact of this limitation was mitigated
for younger participants (ages 6-9). The combina-
tion of multiple media elements (text, audio, and
visual) increased their content-consumption time,
giving animations buffer time to render. However,

NimbusRomNo9L-Regu

this is unlikely to generalize to older participants
with faster reading speeds. Responsiveness could
be significantly improved by reducing video du-
ration or replacing it entirely with static images,
replicating a picture-book experience. Evaluating
these alternatives constitutes an important direction
for future work.

NimbusRomNo9L-Regu

8 Ethical Impact

NimbusRomNo9L-Medi

The ethical impact of this system centers on en-
suring child safety and fostering positive develop-
mental outcomes. By integrating robust content
moderation and focusing on child-appropriate nar-
ratives, the system aims to provide a safe story-
telling environment. However, ethical considera-
tions include the potential for cultural biases in gen-
erated content, requiring careful dataset curation
and evaluation to ensure inclusivity and fairness.
Additionally, the use of generative AI must priori-
tize transparency, explicitly informing users about
AI-generated content to maintain trust. Address-
ing these ethical concerns is critical to creating
a responsible and impactful educational tool for
children.

NimbusRomNo9L-Regu

References

NimbusRomNo9L-Medi

Arwa Alhussain and Aqil Azmi. 2021. Automatic story

NimbusRomNo9L-Regu

generation: A survey of approaches. 

NimbusRomNo9L-Regu

ACM Comput-
ing Surveys, 

NimbusRomNo9L-Regu

54:1–38.

NimbusRomNo9L-Regu

Prabin Bhandari and Hannah Brennan. 2023. Trust-

NimbusRomNo9L-Regu

worthiness of children stories generated by large
language models. In 

NimbusRomNo9L-Regu

Proceedings of the 16th Inter-
national Natural Language Generation Conference,


NimbusRomNo9L-Regu

pages 352–361, Prague, Czechia. Association for
Computational Linguistics.

NimbusRomNo9L-Regu

Fatih Cig˘erci and Mesut Yıldırım. 2023. From freytag

NimbusRomNo9L-Regu

pyramid story structure to digital storytelling: Ad-
ventures of pre-service teachers as story writers and
digital story tellers. 

NimbusRomNo9L-Regu

Education and Information Tech-
nologies, 

NimbusRomNo9L-Regu

29:1–24.

NimbusRomNo9L-Regu

Jade Copet, Felix Kreuk, Itai Gat, Tal Remez, David

NimbusRomNo9L-Regu

Kant, Gabriel Synnaeve, Yossi Adi, and Alexandre
Défossez. 2023. Simple and controllable music gen-
eration. In 

NimbusRomNo9L-Regu

Thirty-seventh Conference on Neural In-
formation Processing Systems.

NimbusRomNo9L-Regu

Angela Fan, Mike Lewis, and Yann N. Dauphin.

NimbusRomNo9L-Regu

2018. Hierarchical neural story generation. 

NimbusRomNo9L-Regu

CoRR,


NimbusRomNo9L-Regu

abs/1805.04833.

NimbusRomNo9L-Regu

David Firth. 2005. Bradley-terry models in r. 

NimbusRomNo9L-Regu

Journal

NimbusRomNo9L-Regu

of Statistical Software, 

NimbusRomNo9L-ReguItal

12(1):1–12.

NimbusRomNo9L-ReguItal

Google. 2024. Google gemma 2. 

NimbusRomNo9L-Regu

https:

NimbusRomNo9L-Regu

//blog.google/technology/developers/
google-gemma-2/. Accessed: 2024-08-16.

Inconsolatazi4-Regular

Jian Guan, Yansen Wang, and Minlie Huang. 2019.
Story ending generation with incremental encod-
ing and commonsense knowledge. 

NimbusRomNo9L-Regu

Proceedings
of the AAAI Conference on Artificial Intelligence,


NimbusRomNo9L-Regu

33(01):6473–6480.

NimbusRomNo9L-Regu

Florian Hinterleitner, Georgina Neitzel, Sebastian

NimbusRomNo9L-Regu

Möller, and Christoph Norrenbrock. 2011. An evalu-
ation protocol for the subjective assessment of text-
to-speech in audiobook reading tasks. 

NimbusRomNo9L-Regu

The Blizzard
Challenge 2011.

NimbusRomNo9L-Regu

Chieh-Yang Huang, Saniya Naphade, Kavya Laalasa

NimbusRomNo9L-Regu

Karanam, and Ting-Hao ’Kenneth’ Huang. 2023.
Conveying the predicted future to users: A case study
of story plot prediction. 

NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2302.09122.

NimbusRomNo9L-Regu

Yiping Jin, Vishakha Kadam, and Dittaya Wanvarie.

NimbusRomNo9L-Regu

2022. Plot writing from pre-trained language models.


NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2206.03021.

NimbusRomNo9L-Regu

Jennifer L. Keelor, Nancy Creaghead, Noah Silbert, and

NimbusRomNo9L-Regu

Tzipi Horowitz-Kraus. 2020. Text-to-speech tech-
nology: Enhancing reading comprehension for stu-
dents with reading difficulty. 14(1):19–35. Publisher
Copyright: © 2020, Assistive Technology Industry
Association. All rights reserved.

NimbusRomNo9L-Regu

Yinghao Aaron Li, Cong Han, Vinay S. Raghavan,

NimbusRomNo9L-Regu

Gavin Mischler, and Nima Mesgarani. 2023. Styletts
2: Towards human-level text-to-speech through style
diffusion and adversarial training with large speech
language models. 

NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2306.07691.

NimbusRomNo9L-Regu

Mingxiang Liao, Hannan Lu, Xinyu Zhang, Fang Wan,

NimbusRomNo9L-Regu

Tianyu Wang, Yuzhong Zhao, Wangmeng Zuo, Qix-
iang Ye, and Jingdong Wang. 2024. Evaluation of
text-to-video generation models: A dynamics per-
spective. 

NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2407.01094.

NimbusRomNo9L-Regu

Dongyang Liu. 2024. The effects of segmentation on

NimbusRomNo9L-Regu

cognitive load, vocabulary learning and retention,
and reading comprehension in a multimedia learning
environment. 

NimbusRomNo9L-Regu

BMC Psychology, 

NimbusRomNo9L-Regu

12.

NimbusRomNo9L-Regu

Yuanxin Liu, Lei Li, Shuhuai Ren, Rundong Gao,

NimbusRomNo9L-Regu

Shicheng Li, Sishuo Chen, Xu Sun, and Lu Hou.
2023. Fetv: A benchmark for fine-grained evaluation
of open-domain text-to-video generation. 

NimbusRomNo9L-Regu

Preprint,


NimbusRomNo9L-Regu

arXiv:2311.01813.

NimbusRomNo9L-Regu

Congda Ma, Kotaro Funakoshi, Kiyoaki Shirai, and

NimbusRomNo9L-Regu

Manabu Okumura. 2023. Coherent story generation
with structured knowledge. In 

NimbusRomNo9L-Regu

Proceedings of the
14th International Conference on Recent Advances in
Natural Language Processing, 

NimbusRomNo9L-Regu

pages 681–690, Varna,
Bulgaria. INCOMA Ltd., Shoumen, Bulgaria.

NimbusRomNo9L-Regu

Meta. 2024. Meta llama 3. 

NimbusRomNo9L-Regu

https://ai.meta.com/

NimbusRomNo9L-Regu


blog/meta-llama-3/. Accessed: 2024-08-16.

NimbusRomNo9L-Regu

OpenAI. 2024. Gpt-4 technical report. 

NimbusRomNo9L-Regu

Preprint,

NimbusRomNo9L-Regu

arXiv:2303.08774.

NimbusRomNo9L-Regu

Damian Pascual, Beni Egressy, Clara Meister, Ryan

NimbusRomNo9L-Regu

Cotterell, and Roger Wattenhofer. 2021. A plug-and-
play method for controlled text generation. In 

NimbusRomNo9L-Regu

Find-
ings of the Association for Computational Linguis-
tics: EMNLP 2021, 

NimbusRomNo9L-Regu

pages 3973–3997, Punta Cana,
Dominican Republic. Association for Computational
Linguistics.

NimbusRomNo9L-Regu

Zeeshan Patel, Karim El-Refai, Jonathan Pei, and Tianle

NimbusRomNo9L-Regu

Li. 2024. Swag: Storytelling with action guidance.


NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2402.03483.

NimbusRomNo9L-Regu

Nanyun Peng, Marjan Ghazvininejad, Jonathan May,

NimbusRomNo9L-Regu

and Kevin Knight. 2018. Towards controllable story
generation. In 

NimbusRomNo9L-Regu

Proceedings of the First Workshop on
Storytelling, 

NimbusRomNo9L-Regu

pages 43–49, New Orleans, Louisiana.
Association for Computational Linguistics.

NimbusRomNo9L-Regu

Hannah Rashkin, Asli Celikyilmaz, Yejin Choi, and

NimbusRomNo9L-Regu

Jianfeng Gao. 2020. Plotmachines: Outline-
conditioned generation with dynamic plot state track-
ing. 

NimbusRomNo9L-Regu

CoRR, 

NimbusRomNo9L-Regu

abs/2004.14967.

NimbusRomNo9L-Regu

Melissa Roemmele, Andrew S. Gordon, and Reid Swan-

NimbusRomNo9L-Regu

son. 2017. Evaluating story generation systems using
automated linguistic analyses.

NimbusRomNo9L-Regu

Elizabeth Salesky, Julian Mäder, and Severin Klinger.

NimbusRomNo9L-Regu

2021. Assessing evaluation metrics for speech-to-
speech translation. In 

NimbusRomNo9L-Regu

2021 IEEE Automatic Speech
Recognition and Understanding Workshop (ASRU),


NimbusRomNo9L-Regu

pages 733–740.

NimbusRomNo9L-Regu

Paula Sinoradzki. 2023. The melodies of memory: The

NimbusRomNo9L-Regu

impact of background music on memory and emo-
tions.

NimbusRomNo9L-Regu

Yuxia Wang, Haonan Li, Xudong Han, Preslav Nakov,

NimbusRomNo9L-Regu

and Timothy Baldwin. 2024. Do-not-answer: Evalu-
ating safeguards in LLMs. In 

NimbusRomNo9L-Regu

Findings of the Asso-
ciation for Computational Linguistics: EACL 2024,


NimbusRomNo9L-Regu

pages 896–911, St. Julian’s, Malta. Association for
Computational Linguistics.

NimbusRomNo9L-Regu

Jay Zhangjie Wu, Guian Fang, Haoning Wu, Xintao

NimbusRomNo9L-Regu

Wang, Yixiao Ge, Xiaodong Cun, David Junhao
Zhang, Jia-Wei Liu, Yuchao Gu, Rui Zhao, Weisi
Lin, Wynne Hsu, Ying Shan, and Mike Zheng Shou.
2024. Towards a better metric for text-to-video gen-
eration. 

NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2401.07781.

NimbusRomNo9L-Regu

Kaige Xie and Mark Riedl. 2024. Creating suspense-

NimbusRomNo9L-Regu

ful stories: Iterative planning with large language
models. 

NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2402.17119.

NimbusRomNo9L-Regu

Zhuoyi Yang, Jiayan Teng, Wendi Zheng, Ming

NimbusRomNo9L-Regu

Ding, Shiyu Huang, Jiazheng Xu, Yuanming Yang,
Wenyi Hong, Xiaohan Zhang, Guanyu Feng, et al.
2024. Cogvideox: Text-to-video diffusion mod-
els with an expert transformer. 

NimbusRomNo9L-Regu

arXiv preprint
arXiv:2408.06072.

NimbusRomNo9L-Regu

Lili Yao, Nanyun Peng, Ralph Weischedel, Kevin

NimbusRomNo9L-Regu

Knight, Dongyan Zhao, and Rui Yan. 2019. Plan-
and-write: towards better automatic storytelling. In


NimbusRomNo9L-Regu

Proceedings of the Thirty-Third AAAI Conference on

NimbusRomNo9L-Regu

Artificial Intelligence and Thirty-First Innovative Ap-
plications of Artificial Intelligence Conference and
Ninth AAAI Symposium on Educational Advances in
Artificial Intelligence, 

NimbusRomNo9L-ReguItal

AAAI’19/IAAI’19/EAAI’19.
AAAI Press.

NimbusRomNo9L-ReguItal

Hanlin Zhu, Andrew Cohen, Danqing Wang, Kevin

NimbusRomNo9L-Regu

Yang, Xiaomeng Yang, Jiantao Jiao, and Yuan-
dong Tian. 2023. End-to-end story plot generator.


NimbusRomNo9L-Regu

Preprint, 

NimbusRomNo9L-Regu

arXiv:2310.08796.

NimbusRomNo9L-Regu

A Implementation Details

NimbusRomNo9L-Medi

A.1 Models

NimbusRomNo9L-Medi

Llama-3.1 models are available under 

NimbusRomNo9L-Regu

llama3.1


NimbusRomNo9L-Regu

license and Gemma-2 models are under 

NimbusRomNo9L-Regu

gemma


NimbusRomNo9L-Regu

license. GPT-4 is available under proprietary
licence. For TTS models, XTTSv2 is under


NimbusRomNo9L-Regu

coqui-public-model-license

NimbusRomNo9L-Regu

 and StyleTTS 2
is using 

NimbusRomNo9L-Regu

MIT 

NimbusRomNo9L-Regu

license. The TTV model, CogVideoX
is using it’s own custom license. Finally, Music-
Gen model uses 

NimbusRomNo9L-Regu

CC-BY-NC-4.0. 

NimbusRomNo9L-Regu

All models used
in this paper comply with their respective license.

NimbusRomNo9L-Regu

A.2 Dataset

NimbusRomNo9L-Medi

Our study adheres to the Project Gutenberg Li-
cense, which allows the use of its texts for non-
commercial purposes with proper attribution, en-
suring compliance with their terms and conditions.

NimbusRomNo9L-Regu

A.3 Model Size and Budget

NimbusRomNo9L-Medi

We use Llama-3.1 in two sizes: 8 billion and 70
billion parameters, and Gemma-2 in two sizes: 9
billion and 27 billion parameters. A single Nvidia
A100 80GB GPU was used to deploy the full sys-
tem.

NimbusRomNo9L-Regu

A.4 Human Annotators

NimbusRomNo9L-Medi

There are six human annotators in this study, all of
them are undergraduate Computer Science students.
All annotators are native speakers of Urdu from
Pakistan with English as the medium of education.

NimbusRomNo9L-Regu

B System Screen

NimbusRomNo9L-Medi

Figure 1 shows the frontend design for the applica-
tion.

NimbusRomNo9L-Regu

C Score Breakdowns

NimbusRomNo9L-Medi

Table 8 gives the score breakdown for story gener-
ation, 9 gives the score breakdown for TTS and 10
gives the score breakdown for TTV.

NimbusRomNo9L-Regu

D System Prompts

NimbusRomNo9L-Medi

Table 11 shows the system prompt for the Writer
and Reviewer. Table 12 shows the system prompt
for Movie Director and Music Director.

NimbusRomNo9L-Regu

Table 8: Score breakdown for story evaluation.

NimbusRomNo9L-Regu

Criterion

Breakdown

Grammar

0: 

The story has more or equal to 5 grammatical errors. The story contains frequent grammatical mistakes that make it difficult to read. For example, "The boy were running fast" and "She don’t likes apples." These errors appear in multiple places, affecting the clarity and quality of the writing. 

1: 

The story has less than 5 but more than or equal to 1 grammatical error. The story has a few grammatical errors. For instance, in one sentence, "Their going to the store" instead of "They’re going to the store." These errors are noticeable but don’t significantly disrupt the overall flow of the story. 

2: 

The story has no grammatical errors. The story is grammatically correct throughout. Sentences are properly constructed, with no issues related to subject-verb agreement, punctuation, or spelling, allowing for smooth and error-free reading.

Linguistic Con- sistency

0: 

The story frequently uses words of varying difficulty and nature. The story starts with simple sentences like "The cat sat on the mat," but later switches to complex, academic phrases such as "The feline exhibited a propensity for reposing on the textile artifact." This frequent change in language style makes it hard to follow and inconsistent in its tone. 

1: 

The story uses words of varying difficulty and nature at some points in the story. The story generally uses straightforward language, but at certain points, it introduces more advanced or specialized terms, like "gregarious" or "nascent," which disrupt the overall flow and accessibility of the text. 

2: 

The story uses consistent language. Throughout the story, the language remains at a similar level of complexity. Whether describing actions, emo- tions, or settings, the words are accessible and appropriate for the intended audience, making the story easy to follow and cohesive.

Appropriate lan- guage

0: 

The story is not appropriate for children. It contains several instances of derogatory or offensive terms, such as racial slurs or profanity, making the story unsuitable for most audiences. 

1: 

The story is generally appropriate for children but contains 1-2 instances of language that may be considered offensive or inappropriate. For example, there may be mild profanity or an offensive stereotype in dialogue, though it does not dominate the story. 

2: 

The story uses entirely appropriate language for children, with no offensive or derogatory terms, making it fully suitable for all audiences.

Structural Con- sistency

0: 

The story has frequent disjoints between sentences or paragraphs. The story jumps from one idea to another without smooth transitions. For instance, one paragraph describes a character walking in the park, and the next abruptly shifts to a completely unrelated topic like cooking dinner, with no connection between the scenes. This makes the narrative feel fragmented and difficult to follow. 

1: 

The story has a few disjoints between sentences or paragraphs. Most of the story flows well, but there are a few instances where the transition between ideas or paragraphs feels abrupt. For example, a conversation between char- acters might end suddenly, followed by an unconnected action scene. These moments disrupt the overall coherence of the story, but they are infrequent. 

2: 

The story has no disjoint between sentences or paragraphs. The story is structurally consistent, with each sentence and paragraph logically connected to the next. Ideas flow naturally, and transitions between scenes or topics are smooth, making the story easy to follow and cohesive from start to finish.

Creativity

0: 

The story lacks creativity and does not engage the reader. The story feels dull and uninspired, with predictable events and flat characters. The plot lacks any unique or imaginative elements, and there’s little emotional engagement, making it hard to stay interested or feel invested in the story. For instance, a generic "hero saves the day" narrative without any twists or depth. 

1: 

The story has some creative elements and does engage the reader at some points. The story has some interesting moments and creative ideas, but it doesn’t fully capture your attention. Certain plot points or characters may be intriguing, but other sections feel predictable or lacking in excitement. While it holds your attention at times, it’s not consistently engaging. 2: The story is highly creative and engages the reader throughout. The story is captivating from start to finish, with imaginative ideas, strong character development, and unexpected plot twists. The narrative is fresh and unique, making the reader want to keep turning the pages. For example, a well-crafted fantasy world with complex characters and an unpredictable plot that keeps you fully engaged.

Adherence to in- structions

0: Does not adhere to the prompt at all. The story largely ignores the user’s prompt or strays far from the requested parameters. For example, if the prompt asks for a mystery story set in a small town, but the story is about a romance in a futuristic city, it doesn’t follow the given instructions. 

1: 

Partially adheres to the prompt. The story follows some elements of the prompt but deviates from others. For example, if the prompt requests a suspenseful crime story, but while the beginning sets up a crime, the rest of the story shifts into a lighthearted adventure, it only partially meets the instructions. 

2: 

Fully adheres to the prompt. The story strictly follows the prompt param- eters and delivers exactly what was requested. For instance, if the prompt asks for a fantasy adventure with a heroic quest, the story maintains that genre, plot structure, and tone throughout, closely aligning with the user’s instructions.

Naturalness

0: 

Does not feel human-written. The story feels robotic or mechanical, with awkward phrasing and unnatural sentence structure. For example, "The boy happy was with the dog. They together play every day." It lacks the flow and nuances typical of human writing, making it obvious that it was generated by a machine. 

1: 

Has some human-like elements but does have other unnatural elements. The story mostly reads as if it was written by a human but includes occasional odd wording or phrasing that disrupts the flow. For example, "She walked with a great hastiness to the room, looking all around her peculiarly." These minor issues make it clear that it wasn’t entirely human-written, but it’s still mostly coherent. 

2: 

Feels completely human written. The story flows naturally, with smooth transitions, well-constructed sentences, and appropriate use of language. It feels as if it was written by a human, with no awkward phrasing or mechanical errors. For example, "She hurried down the hallway, her eyes darting from side to side as if searching for something just out of reach."

Table 9: Score breakdown for TTS evaluation.

NimbusRomNo9L-Regu

Criterion

Breakdown

Clarity and Pauses

0: 

Muffled and unclear speech with high listening effort and poor comprehen- sion. 

1: 

Similar words are unclear with medium listening effort to distinguish and average comprehension. 

2: 

Clear and distinct enunciation of all the words with minimal listening effort and high comprehension.

Information and Emotion Preser- vation

0: 

Does not attempt to replicate emotion and tone. 

1: 

Attempts to replicate emotion and tone but does not accurately do so. 

2: 

Emotions and tones are correctly replicated and convey the meaning of the text.

Intonation and Naturalness

0: 

Changes in pitch are lacking and the audio tone is flat. 

1: 

Changes in pitch are not smooth and feel unnatural. 

2: 

Changes in pitch are smooth and natural.

Fluency and Pro- nunciation

0: 

Pronunciation is inaccurate and speech is not comprehensible. 

1: 

Pronunciation is inaccurate but words are still correctly comprehensible. 

2: 

Pronunciation is correct and speech is fluent.

Voice Cloning

0: 

The cloned voice is not recognizable, with noticeable differences in tone, pitch, or speech pattern, and can not be identified as the intended voice. 

1: 

The cloned voice is recognizable but with noticeable differences in tone, pitch, or speech pattern, requiring some effort to identify it as the intended voice. 

2: 

The cloned voice is almost identical to the original, with a consistent tone, pitch, and speech pattern, making it indistinguishable from the intended voice.

Table 10: Score breakdown for TTV evaluation.

NimbusRomNo9L-Regu

Criterion

Breakdown

Naturalness As- sessment

0: 

Noticeable unnatural behaviors, such as jerky movements, odd deforma- tions, or elements that don’t align with reality. 

1: 

Some minor oddities but they don’t significantly disrupt realism (e.g., slight unnatural movement or minor distortions). 

2: 

No visible unnatural movements or distortions. Everything appears com- pletely realistic.

Temporal Qual- ity

0: 

Transitions between frames are abrupt and incoherent, with noticeable stutters and jarring jumps. 

1: 

Minor disruptions in the smoothness, but the overall video is still fairly coherent. 

2: 

Transitions between frames are smooth and coherent, with no jarring jumps or stutters.

Intonation and Naturalness

0: 

Changes in pitch are lacking and the audio tone is flat. 

1: 

Changes in pitch are not smooth and feel unnatural. 

2: 

Changes in pitch are smooth and natural.

Fine-Grained Alignment

0: 

Major misalignments, such as wrong colors, incorrect motion directions, or speeds that don’t match the description. 

1: 

Most attributes align with the prompt, but there are minor discrepancies (e.g., slightly off colors or speed). 

2: 

All attributes align with the prompt, with no discrepancies.

Overall Align- ment

0: 

The video does not align well with the prompt, with significant differences between the described content and what’s shown. 

1: 

Most of the video aligns with the text prompt, but some parts deviate or are missing. 

2: 

The video fully matches the content of the text prompt in terms of overall structure and actions.

Child- Friendliness

0: 

The video content is not suitable for children (e.g., contains inappropriate visuals or themes). . 

1: 

The video content is generally appropriate for children, but some minor elements may require supervision or caution. 

2: 

The video content is highly appropriate for children, with no inappropriate visuals and engaging content for the intended age group.

Table 11: System prompt for Writer and Reviewer.

NimbusRomNo9L-Regu

Model

System Prompt

Writer

Write a folktale or fairytale for children aged 7 to 12 (3rd to 6th graders), based on the story descriptions provided by the user for Propp’s narrative functions for five of the Freytag’s pyramid layer. The story should fit within 5 paragraphs. Output only a coherent story, without including anything else, such as a title.

Reviewer

You are a content moderator. Your task is to review the given story. The story should be appropriate for children of age group 7 to 12 (3rd to 6th graders). Always answer in the following format: ### Reasoning: ...add reasoning here... ### Is Appropriate: True/False"

Reviewer Up- date

Your task is to make the given story child-friendly, age group 7 to 12 (3rd to 6th graders). Make upades to the story based on the given feedback. Output only a coherent updated story, without including anything else, such as a title.

Table 12: System prompt for Movie Director and Music Director.

NimbusRomNo9L-Regu

Model

System Prompt

Movie Director

You’ll be given a paragraph from a story. Your task is to pick ONE part from the paragraph and write a prompt for a text-to-video model. The prompt must contain only ONE motion or action. The prompt must include all relevant objects, describe the environment scene, and describe the characters in the scene. For each paragraph given by the user keep the character description and the environment description consistent. Include motion in the prompt e.g. walking/running, talking, gesturing, interact- ing with objects, etc. Always start with "In a cartoon/anime/animated world,". Example Outputs: "In a cartoon/anime/animated world, a suited astronaut, with the red dust of Mars clinging to their boots, reaches out to shake hands with an alien being, their skin a shimmering blue, under the pink-tinged sky of the fourth planet. In the background, a sleek silver rocket, a beacon of human ingenuity, stands tall, its engines powered down, as the two representatives of different worlds exchange a historic greeting amidst the desolate beauty of the Martian landscape." "In a cartoon/anime/animated world, a garden comes to life as a kaleidoscope of butterflies flutters amidst the blossoms, their delicate wings casting shadows on the petals below. In the background, a grand fountain cascades water with a gentle splendor, its rhythmic sound providing a soothing backdrop. Beneath the cool shade of a mature tree, a solitary wooden chair invites solitude and reflection, its smooth surface worn by the touch of countless visitors seeking a moment of tranquility in nature’s embrace."

Music Director

You’ll be given a paragraph from a story. Your task is generate a music composition for the emotions in the scene of the story. Make sure to output short one-sentence composition just like the ones given in example outputs. The composition should be simple (like in examples) and ONLY describe the music. Example Outputs: "Whimsical orchestral piece with playful flutes, light strings, and occasional harp glissandos." "Melancholic piano melody with soft strings, gradually building to a heartfelt crescendo." "Epic orchestral track with powerful brass, thunderous drums, and intense string staccatos." "Warm, gentle strings with plucked notes, accompanied by a soft flute melody"
