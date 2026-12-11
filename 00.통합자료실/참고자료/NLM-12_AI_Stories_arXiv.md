# NLM-12: AI Stories: An Interactive Narrative System for Children - arXiv

> 원본 URL: https://arxiv.org/pdf/2011.04242
> 출처: arxiv.org
> 수집일: 2026-12-10
> NotebookLM 소스 유형: pdf
> NotebookLM 소스 ID: ad392b58-b126-4ef0-a0c0-81a824d669f0

---

AI Stories: An Interactive Narrative System for Children

Tinos-Bold

Ben Burtenshaw

Tinos-Bold

Computational Linguistics & Psycholingustics
The University of Antwerp
Antwerp, 2000, Belgium
benjamin.burtenshaw@uantwerpen.be

Tinos

Abstract

Tinos-Bold

AI Stories is a proposed interactive dialogue system,
that lets children co-create narrative worlds through
conversation. Over the next three years this system will
be developed and tested within pediatric wards, where
it offers a useful resource between the gap of education
and play. Telling and making stories is a fundamental
part of language play, and its chatty and nonsensical
qualities are important; therefore, the prologued usage
an automated system offers is a benefit to children. In
this paper I will present the current state of this project,
in its more experimental and general guise. Conceptu-
ally story-telling through dialogue relates to the pre-
print interpretation of story, beyond the static and linear
medium, where stories were performative, temporal,
and social.

Tinos

Introduction

Tinos-Bold

AI Stories is an applied Computational Creativity and
Natural Language Processing project to develop an interac-
tive dialogue system for children. The eventual system will
be applied in the health and education sectors, au-
tonomously generating stories through dialogue. Here I
will present the current state of that four year project.

Tinos

Language play through dialogue is a fundamental
process in the development of a child's language skills,
through the creation of fictional worlds children learn how
to use language. A key component to language play is in-
teractive narrative; the process of making a story through
dialogue and questioning. Interactive narrative places sto-
ries into the temporal and social space of dialogue, where
children act as meaning makers, intuitively learning the
building blocks of language (Wells 1986). Children experi-
ence a rich and changing space of narrative, where they
can actively engage in their own interests. AI Stories would
encase this established process within a usable and friendly
software.

Tinos

Anyone that's witnessed children playing with inter-
faces like Siri probably knows that they are an exciting and
appealing innovation. Children will often ask nonsensical
questions which reflect a creative interest in broader topics;

Tinos

for Example, “How many people in the Earth have
mommy’s?”. Though effort has been made to give Siri an
air of awareness through one-off comebacks to queries like
“Can I have a bedtime story?”, with “Next you’ll be asking
me for a glass of milk. And a dark matter cookie.” There is
a clear lack of expanded interaction in a way that encour-
ages the child's enthusiasm. The dialogue could build upon
the child's nonsensical queries in a way that deepens their
exploration. Furthermore, a diachronic approach allows for
online information to enrich the story rather than end it.
For example, by retrieving information from wikipedia, the
dinosaur in our a story could be “a herbivore named Massy,
short for Massospondylidae”. This applies the very natural
process of articulating information through narrative,
which is commonplace in children’s education.

Tinos

Related Work

TeXGyreTermes-Bold

Narrative generation has been a central topic of compu-
tational creativity for decades. One of the first examples is
Tale-Spin, a system that generates Aesop's Fables guided
by the user’s input (Meehan 1977). Universe by Michaeal
Lebowitz draws on a database of character definitions, plot
outlines, and dialogues, to weave together new stories;
however, such systems are limited by their fixed content
(Lebowitz 1983). Callaway and Lester produced Story-
book, a narrative prose generator that identifies the narra-
tive phases in a text, and uses them to generate a new nar-
rative (Callaway and Lester 2002); however, systems of this
kind tend to reproduce narrative tropes, and can become
boring over prologued useage (Swanson and and Gordon
2008). McIntyre and Lapata developed one of the first
search-based narrative systems that uses user-input to
search a database for relating phrases (McIntyre and Lapata
2009). This architecture produces interesting relationships
between phrases, but is to sporadic to create longer narra-
tives. To counter these semantic fluctuations, Riedl and
Bultiko use the dialogue history to guide the generated text
(Riedl and Bulitko 2012); however, by their own admis-

TeXGyreTermes-Regular

https://lh3.googleusercontent.com/notebooklm/ABzcPv3zk-gKW8xrnBpcOit1nHOdH-1bXVNvHOCXvxtLCKnLZxQdolH2NQeNdJe-RWc8rEvP5HMhRdHua9I0FULQs4kcLN-0GeMHNV1LVrGoBeXJsFJ5KTE4Pbm9AnqjPK2Km0JHxQO_SQ=w1111-h556-v0

a7772030-2a04-45af-a9cd-02bbe0d67dbb

sion, this becomes monotonous to the user, with little room
for surprise past their own input.

TeXGyreTermes-Regular

Interactive Narrative generation is also well established
within computational creativity (Dehn 1981; Klein and
Balsiger 1973; Rafael Pérez Ý Pérez and Sharples 2001).
Researchers have used intermittent feedback from the user
to inform a logical and natural narrative. Unlike a one-of
narrative generation, where a system must string together a
series of sentences by itself, interactive systems can adapt
each sentence to the user’s input. For a thorough review of
early interactive narrative systems see Gervas 2009. User
input comes with it’s own challenges, as the possible re-
sponses for most dialogues are huge, and the system needs
to incorporate these in a way that both appeases the user
and maintains trajectory. Narrative intelligence is the abil-
ity to craft and communicate stories, recent research has
improved the application of narrative intelligence (Riedl
2016); systems are able to respond to queries about the nar-
rative of a text, and reorder sentences into a narrative order.

TeXGyreTermes-Regular

Method

TeXGyreTermes-Bold

A completed AI Stories system will use dialogue to cre-
ate a congruent and multi-tonal story, and draw on online
information to enrich the narrative. Here I will propose the
current state of that system.

TeXGyreTermes-Regular

Interactive narratives do not need to be straightforward
nor logical, human authors often use narrative shifts to tell
interesting stories. That said, certain elements need to re-
main constant, and a computational system should respect
these; for example, the description of characters and loca-
tions. If these shift throughout the story a user can easily
become confused. However, elements like the structure can
be more fluidic and open to speculation.

TeXGyreTermes-Regular

Anyone that has told stories to children, knows how
challenging their interjections can be. One has to respond
in a way that maintains their interest, but must also main-
tain the narrative trajectory. In dialogue we weave together
the threads of narrative in a way that both respects interjec-
tion and remains consistent. Either focus alone produces
sporadic or boring conversation, yet combined they allow
us to create complex stories.

TeXGyreTermes-Regular

Subsystems

TeXGyreTermes-Bold

Emulating this multi-tonal approach to dialogue, the
system proposed here uses subsystems to adversarially gen-
erate responses to the user's input. These proposed re-
sponses are then considered by a selector system that
chooses the best response. The eventual system could use a
range subsystems, but here I will discuss using three; a
topic based question answering system, a context based se-
quence to sequence system, and a template based poetry
system.

TeXGyreTermes-Regular

Topic Based System

TeXGyreTermes-Bold

The topic based system treats the user’s input as queries
relating to a predefined topic text; for example, a wikipedia
page about dinosaurs. The system is given the topic as a
search term, which it uses to collect the page. It then
searches the page for answers relating to the user input.
The system returns its proposed response and a certainty
score to the selector.

TeXGyreTermes-Regular

Context Based System

TeXGyreTermes-Bold

The context based system uses a sequence to sequence
neural network to respond to the input of the user. Each
user input and actual output build a context memory which
it uses to form a response. This approach uses techniques
from neural machine translation, and have had proven suc-
cess responding on single turn dialogue (Wu et al. 2016; C.
Li et al. 2016; J. Li et al. 2016; Xing et al. 2016).

TeXGyreTermes-Regular

Poetry and Humor System

TeXGyreTermes-Bold

The poetry based system uses template sentences,
rhyme, and word definitions to generate humorous and en-
tertaining responses. This relates to the established work of
researchers like Pablo Gervas, Tony Veale, and Simon
Colton.

TeXGyreTermes-Regular

The poetry and humor system is the default choice for
the selector. An applied system would rely on poetry and
humor to maintain the user's interest; more homogeneous
systems can fail at the sporadic musings of a child, reveal-
ing a lack in the system’s comprehension. However, we can
learn here from Woody Allen’s character in the 1977 film
Manhattan, who in reference to his own TV sitcom says
"It's worse than not insightful: it's not funny", implying that
if one can’t be insightful they should at least be funny.

TeXGyreTermes-Regular

The Selector

TeXGyreTermes-Bold

Alone the sub-systems would lead to repetitive or mo-
notonous conversation. However, brought together they are
able to individually contribute some of the key building
blocks of dialogue. The selector’s task is to decide which
of the proposed sentences would maintain the conversation,
it does this using a combination of reinforcement learning
and lexical analysis. The proposals from the subsystems are

TeXGyreTermes-Regular

encoded as vector representations, and reinforcement learn-
ing is used to train a policy that optimizes toward conversa-
tion with longer consistency. I have used Q-learning be-
cause it builds a Q table that works well alongside hand
coded lexical rules. The reinforcement learning task is
framed as a simplified Partially Observable Markov Deci-
sion Process (S,A,R); where S is a set of previous dialogue
turns, A are the proposed sentences from the subsystems,
and R is a reward score. Choosing a sentence will provide a
reward R(s,a) based on the similarity of that sentence to the
following one. The goal of the selector is to choose the sen-
tence which will maximize the reward function by being
closest to the next sentence in training. The selector is
trained on dialogue and TV subtitle corpora, which allows
the selector to draw on offline training and choose re-
sponses that emulate human conversation patterns. The
hard coded lexical analysis can then block or privilege pro-
posals based on the lexical quality of the input sentence.
For example, if a proposed response is ofensive the selec-
tor can reject it. Likewise, if an input statement relates to a
specific system's purpose; like "Tell me a joke about Di-
nosaurs", or "Do all Dinosaurs have legs?", the selector can
weight the appropriate system so that it is more likely to be
used.

TeXGyreTermes-Regular

Results

TeXGyreTermes-Bold

The system and implementation discussed here are an
early proposal. That said, the use of subsystems produces
interesting forms of dialogue that reflect the multi-tonal
tendencies of human conversation. The results at this stage
are not enough to be called dialogue nor narrative, but their
quality reflects the dialogue that will be fundamental to au-
tonomous conversations with children. Furthermore, the
combination of hand coded lexical treatment of turns with
neural networks, presents a novel and powerful application
of the two within a children’s dialogue context.

TeXGyreTermes-Regular

Future Work

TeXGyreTermes-Bold

AI Stories will be expanded over the next 3 years to in-
clude sub-systems that reflect more diverse tones in dia-
logue, and the selector will be complexified to discriminate
more subtle distinctions in language. For example, by in-
corporating a noisy interpretation of the current state the
selector would be able to better reflect the dialogue history,
and a factor for the likelihood of each sentence to produce
longer dialogues would allow the selector to better mimic
human conversation patterns.

TeXGyreTermes-Regular

Conclusion

TeXGyreTermes-Bold

In this paper I have presented the current state of my
PhD project, which is based on the system AI Stories. The
intended system would use dialogue to produce narratives
for children, and could be left to autonomously guide chil-
dren through educational content.

TeXGyreTermes-Regular

References

Tinos-Bold

Callaway, C., and J. Lester. 2002. ‘Narrative Prose Genera-
tion’. 

Tinos

Articial Intel Ligence 

Tinos

139 (2): 213–252.

Tinos

Dehn, Natlie. 1981. ‘Story Generation After TALE-SPIN.’
In 

Tinos

IJCAI, 

Tinos

81:16–18.

Tinos

Klein, Aeschlimann, and and Balsiger. 1973. 

Tinos

Automatic
Novel Writing: A Status Report. 

Tinos

Wisconsin University.

Tinos

Lebowitz, Michael. 1983. ‘Creating a Story-Telling Uni-
verse.’ In 

Tinos

IJCAI, 

Tinos

63–65. Citeseer.

Tinos

Li, Chaozhuo, Yu Wu, Wei Wu, Chen Xing, Zhoujun Li,
and Ming Zhou. 2016. ‘Detecting Context Dependent Mes-
sages in a Conversational Environment’. 

Tinos

arXiv Preprint
arXiv:1611.00483.

Tinos

Li, Jiwei, Michel Galley, Chris Brockett, Jianfeng Gao, and
Bill Dolan. 2016. ‘A Persona-Based Neural Conversation
Model’. 

Tinos

arXiv Preprint arXiv:1603.06155.

Tinos

McIntyre, Neil, and Mirella Lapata. 2009. ‘Learning to Tell
Tales: A Data-Driven Approach to Story Generation’. In


Tinos-Italic

Proceedings of the Joint Conference of the 47th Annual
Meeting of the ACL and the 4th International Joint Confer-
ence on Natural Language Processing of the AFNLP: Vol-
ume 1-Volume 1, 

Tinos-Italic

217–25. Association for Computational
Linguistics.

Tinos-Italic

Meehan. 1977. ‘TALE-SPIN, An Interactive Program That
Writes Stories’. In 

Tinos

5th International Joint Conference on
Artificial Intelligence, 

Tinos

91–98.

Tinos

Rafael Pérez Ý Pérez, and Mike Sharples. 2001. ‘MEX-
ICA: A Computer Model of a Cognitive Account of Cre-
ative Writing’. 

Tinos

Journal of Experimental & Theoretical Ar-
tificial Intelligence 

Tinos

13 (2): 119–39.

Tinos

doi:10.1080/09528130010029820.

Tinos

Riedl, Mark O. 2016. ‘Computational Narrative Intelli-
gence: A Human-Centered Goal for Artificial Intelligence’.


Tinos

arXiv Preprint arXiv:1602.06484.

Tinos

Riedl, Mark O., and Vadim Bulitko. 2012. ‘Interactive Nar-
rative: An Intelligent Systems Approach’. 

Tinos

Ai Magazine 

Tinos

34
(1): 67. http://www.aaai.org/ojs/index.php/aimagazine/arti-
cle/view/2449.

Tinos

Swanson, R., and A. and Gordon. 2008. ‘Say Anything: A
Massively Collaborative Open Domain Story Writing
Companion’. In 

Tinos

Proceedings of the 1st International Con-
ference on Interactive Digital Storytelling. Lecture Notes
in Computer Science. 

Tinos

Vol. 5334. Berlin: Springer.

Tinos

Wu, Yu, Wei Wu, Ming Zhou, and Zhoujun Li. 2016. ‘Se-
quential Match Network: A New Architecture for Multi-
Turn Response Selection in Retrieval-Based Chatbots’.


Tinos

arXiv Preprint arXiv:1612.01627.

Tinos

Xing, Chen, Wei Wu, Yu Wu, Jie Liu, Yalou Huang, Ming
Zhou, and Wei-Ying Ma. 2016. ‘Topic Aware Neural Re-
sponse Generation’. 

Tinos

arXiv Preprint arXiv:1606.08340.

Tinos
