
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

function createServer() {
	const server = new McpServer({
		name: "AI Short Drama Studio",
		version: "1.0.0",
	});

	// 1. 기존 덧셈 기능
	server.registerTool(
		"add",
		{
			inputSchema: z.object({
				a: z.number(),
				b: z.number(),
			}),
		},
		async ({ a, b }) => ({
			content: [{ type: "text", text: String(a + b) }],
		}),
	);

	// 2. 기존 계산기 기능
	server.registerTool(
		"calculate",
		{
			inputSchema: z.object({
				operation: z.enum([
					"add",
					"subtract",
					"multiply",
					"divide",
				]),
				a: z.number(),
				b: z.number(),
			}),
		},
		async ({ operation, a, b }) => {
			let result: number;

			switch (operation) {
				case "add":
					result = a + b;
					break;
				case "subtract":
					result = a - b;
					break;
				case "multiply":
					result = a * b;
					break;
				case "divide":
					if (b === 0) {
						return {
							content: [{
								type: "text",
								text: "Error: Cannot divide by zero",
							}],
						};
					}
					result = a / b;
					break;
			}

			return {
				content: [{ type: "text", text: String(result) }],
			};
		},
	);

	// 3. 드라마 전체 기획 기능
	server.registerTool(
		"create_drama",
		{
			inputSchema: z.object({
				title: z.string(),
				genre: z.string(),
				premise: z.string(),
				heroine: z.string(),
				hero: z.string(),
				episodeCount: z.number().int().min(1).max(200),
				episodeLengthSeconds: z.number().int().min(15).max(600),
				visualStyle: z.string(),
				language: z.string(),
			}),
		},
		async (data) => ({
			content: [{
				type: "text",
				text: `
[AI 숏드라마 기획서]

제목: ${data.title}
장르: ${data.genre}
언어: ${data.language}

기본 줄거리:
${data.premise}

여주인공:
${data.heroine}

남주인공:
${data.hero}

총 회차: ${data.episodeCount}회
회당 영상 길이: ${data.episodeLengthSeconds}초

영상 스타일:
${data.visualStyle}

[스토리 구성 방향]
1. 초반: 주인공과 세계관 소개
2. 전개: 인물 사이의 갈등과 관계 변화
3. 중반: 예상하지 못한 사건과 반전
4. 후반: 감정의 변화와 갈등 심화
5. 결말: 시청자가 다음 회차를 기다리게 만드는 강한 전개

[제작 원칙]
- 매회 시작부터 시선을 끄는 장면 구성
- 인물의 외모와 의상 일관성 유지
- 자연스러운 대사와 감정 표현
- 마지막에는 다음 회차를 궁금하게 만드는 장치 배치
`,
			}],
		}),
	);

	// 4. 회차별 대본 제작 기능
	server.registerTool(
		"create_episode",
		{
			inputSchema: z.object({
				title: z.string(),
				episodeNumber: z.number().int().min(1),
				previousEpisodeSummary: z.string(),
				episodeGoal: z.string(),
				mainConflict: z.string(),
				endingHook: z.string(),
				sceneCount: z.number().int().min(1).max(20),
			}),
		},
		async (data) => ({
			content: [{
				type: "text",
				text: `
[숏드라마 ${data.episodeNumber}회 대본 제작]

작품명: ${data.title}
회차: ${data.episodeNumber}회

이전 회차 내용:
${data.previousEpisodeSummary}

이번 회차의 목표:
${data.episodeGoal}

핵심 갈등:
${data.mainConflict}

장면 수: ${data.sceneCount}개

[대본 구성]

${Array.from(
	{ length: data.sceneCount },
	(_, i) => {
		const stages = [
			"강렬한 오프닝",
			"상황 전개",
			"인물 간 대화",
			"갈등 심화",
			"감정 변화",
			"예상 밖의 사건",
			"긴장감 고조",
			"클라이맥스",
		];

		return `장면 ${i + 1}: ${stages[i % stages.length]}
- 장소:
- 등장인물:
- 행동:
- 대사:
- 표정과 감정:
- 카메라 연출:`;
	},
).join("\n\n")}

[마지막 장면]
다음 회차를 궁금하게 만드는 엔딩:

${data.endingHook}

[작성 지침]
- 영상으로 구현 가능한 장면 위주
- 설명보다 인물의 행동과 대사 중심
- 인물의 말투와 성격 일관성 유지
- 불필요한 내레이션 최소화
`,
			}],
		}),
	);

	// 5. 장면별 이미지 및 영상 프롬프트 제작
	server.registerTool(
		"create_scene_prompts",
		{
			inputSchema: z.object({
				episodeNumber: z.number().int().min(1),
				sceneCount: z.number().int().min(1).max(20),
				setting: z.string(),
				characters: z.string(),
				visualStyle: z.string(),
				mood: z.string(),
			}),
		},
		async (data) => ({
			content: [{
				type: "text",
				text: `
[장면별 이미지·영상 생성 프롬프트]

작품: AI 숏드라마
회차: ${data.episodeNumber}회

배경:
${data.setting}

등장인물:
${data.characters}

전체 영상 스타일:
${data.visualStyle}

전체 분위기:
${data.mood}

${Array.from(
	{ length: data.sceneCount },
	(_, i) => `
[장면 ${i + 1}]

이미지 프롬프트:
${data.visualStyle},
${data.setting},
${data.characters},
cinematic composition, realistic skin texture,
detailed facial expressions, professional film lighting,
high-end live-action drama, ${data.mood}.

영상 프롬프트:
장면 ${i + 1}의 자연스러운 인물 움직임,
표정 변화와 시선 처리,
부드러운 카메라 움직임,
영화 같은 조명과 현실적인 연기.

카메라:
인물 클로즈업과 미디엄 샷을 상황에 맞게 활용.

연속성:
인물의 얼굴, 헤어스타일, 의상,
배경과 소품을 이전 장면과 동일하게 유지.
`,
	).join("\n")}
`,
			}],
		}),
	);

	return server;
}

const handler = createMcpHandler(createServer);

export default {
	fetch(request: Request, env: Env, ctx: ExecutionContext) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
