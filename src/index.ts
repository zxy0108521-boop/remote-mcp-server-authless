
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";
import { env as workerEnv } from "cloudflare:workers";

// Shotstack API 환경 설정
const SHOTSTACK_URL = "https://api.shotstack.io/edit/stage";

type ShotstackResponse = {
	success?: boolean;
	message?: string;
	response?: {
		id?: string;
		status?: string;
		url?: string;
		error?: string;
		message?: string;
	};
};

// 공개 HTTPS 영상·이미지 주소 검사
const mediaUrl = z.string().url().refine(
	(value) => value.startsWith("https://"),
	"HTTPS 주소를 입력해 주세요.",
);

// 영상 클립 입력 형식
const clipSchema = z.object({
	type: z.enum(["image", "video"]),
	src: mediaUrl,
	duration: z.number().min(1).max(30),
});

const videoInputSchema = z.object({
	clips: z.array(clipSchema).min(1).max(12),
	audioUrl: mediaUrl.optional(),
});

// Shotstack API 호출 공통 함수
async function shotstackFetch(
	path: string,
	init: RequestInit = {},
): Promise<ShotstackResponse> {
	const apiKey = (
		workerEnv as unknown as {
			SHOTSTACK_SANDBOX_API_KEY?: string;
		}
	).SHOTSTACK_SANDBOX_API_KEY;

	if (!apiKey) {
		throw new Error("Shotstack API Key가 등록되지 않았습니다.");
	}

	const response = await fetch(
		`${SHOTSTACK_URL}${path}`,
		{
			...init,
			headers: {
				Accept: "application/json",
				"Content-Type": "application/json",
				"x-api-key": apiKey,
				...init.headers,
			},
		},
	);

	const result =
		await response.json() as ShotstackResponse;

	if (!response.ok || result.success === false) {
		throw new Error(
			result.message || `Shotstack API 오류: ${response.status}`,
		);
	}

	return result;
}

// 영상 길이 계산
function getTotalDuration(
	clips: z.infer<typeof clipSchema>[],
): number {
	return clips.reduce(
		(total, clip) => total + clip.duration,
		0,
	);
}

// MCP 서버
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
			content: [
				{ type: "text", text: String(a + b) },
			],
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
				content: [
					{ type: "text", text: String(result) },
				],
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
5. 결말: 다음 회차를 기다리게 만드는 강한 전개

[제작 원칙]
- 매회 시작부터 시선을 끄는 장면 구성
- 인물의 외모와 의상 일관성 유지
- 자연스러운 대사와 감정 표현
- 다음 회차를 궁금하게 만드는 엔딩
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
		async (data) => {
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

			const scenes = Array.from(
				{ length: data.sceneCount },
				(_, i) => `
장면 ${i + 1}: ${stages[i % stages.length]}
- 장소:
- 등장인물:
- 행동:
- 대사:
- 표정과 감정:
- 카메라 연출:
`,
			).join("\n");

			return {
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
${scenes}

[마지막 장면]
${data.endingHook}

[작성 지침]
- 영상으로 구현 가능한 장면 위주
- 인물의 행동과 대사 중심
- 인물의 말투와 성격 일관성 유지
- 불필요한 내레이션 최소화
`,
				}],
			};
		},
	);

	// 5. 장면별 이미지 및 영상 프롬프트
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
		async (data) => {
			const prompts = Array.from(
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
인물의 자연스러운 움직임,
표정 변화와 시선 처리,
부드러운 카메라 움직임,
영화 같은 조명과 현실적인 연기.

카메라:
인물 클로즈업과 미디엄 샷 활용.

연속성:
얼굴, 헤어스타일, 의상, 배경과 소품 유지.
`,
			).join("\n");

			return {
				content: [{
					type: "text",
					text: `
[장면별 이미지·영상 생성 프롬프트]
회차: ${data.episodeNumber}회

배경:
${data.setting}

등장인물:
${data.characters}

영상 스타일:
${data.visualStyle}

분위기:
${data.mood}

${prompts}
`,
				}],
			};
		},
	);

	// 6. 영상 제작 준비
	server.registerTool(
		"prepare_video",
		{
			inputSchema: videoInputSchema,
		},
		async ({ clips, audioUrl }) => {
			const totalDuration = getTotalDuration(clips);

			if (totalDuration > 60) {
				return {
					content: [{
						type: "text",
						text: "테스트 영상은 최대 60초까지 가능합니다.",
					}],
				};
			}

			return {
				content: [{
					type: "text",
					text: JSON.stringify({
						ready: true,
						aspectRatio: "9:16",
						duration: totalDuration,
						clipCount: clips.length,
						audioIncluded: Boolean(audioUrl),
						message: "준비 완료. render_video를 실행하세요.",
					}, null, 2),
				}],
			};
		},
	);

	// 7. 세로형 영상 렌더링
	server.registerTool(
		"render_video",
		{
			inputSchema: videoInputSchema,
		},
		async ({ clips, audioUrl }) => {
			try {
				const totalDuration = getTotalDuration(clips);

				if (totalDuration > 60) {
					throw new Error("영상 길이는 최대 60초입니다.");
				}

				let start = 0;

				const visualClips = clips.map((clip) => {
					const currentStart = start;
					start += clip.duration;

					return {
						asset: {
							type: clip.type,
							src: clip.src,
						},
						start: currentStart,
						length: clip.duration,
					};
				});

				const tracks: Array<{ clips: unknown[] }> = [
					{ clips: visualClips },
				];

				if (audioUrl) {
					tracks.push({
						clips: [{
							asset: {
								type: "audio",
								src: audioUrl,
							},
							start: 0,
							length: totalDuration,
						}],
					});
				}

				const result = await shotstackFetch(
					"/render",
					{
						method: "POST",
						body: JSON.stringify({
							timeline: {
								tracks,
							},
							output: {
								format: "mp4",
								size: {
									width: 720,
									height: 1280,
								},
							},
						}),
					},
				);

				return {
					content: [{
						type: "text",
						text: JSON.stringify({
							message: "영상 렌더링 요청 완료",
							renderId: result.response?.id,
							status: "queued",
							aspectRatio: "9:16",
							duration: totalDuration,
						}, null, 2),
					}],
				};
			} catch (error) {
				return {
					content: [{
						type: "text",
						text: `영상 제작 오류: ${String(error)}`,
					}],
				};
			}
		},
	);

	// 8. 영상 렌더링 상태 확인
	server.registerTool(
		"check_video_status",
		{
			inputSchema: z.object({
				renderId: z.string().uuid(),
			}),
		},
		async ({ renderId }) => {
			try {
				const result = await shotstackFetch(
					`/render/${encodeURIComponent(renderId)}`,
				);

				return {
					content: [{
						type: "text",
						text: JSON.stringify(
							result.response,
							null,
							2,
						),
					}],
				};
			} catch (error) {
				return {
					content: [{
						type: "text",
						text: `상태 확인 오류: ${String(error)}`,
					}],
				};
			}
		},
	);

	// 9. 완성된 영상 주소 확인
	server.registerTool(
		"get_video_result",
		{
			inputSchema: z.object({
				renderId: z.string().uuid(),
			}),
		},
		async ({ renderId }) => {
			try {
				const result = await shotstackFetch(
					`/render/${encodeURIComponent(renderId)}`,
				);

				const video = result.response;

				if (video?.status !== "done") {
					return {
						content: [{
							type: "text",
							text: `영상 제작 중입니다. 현재 상태: ${video?.status ?? "확인 중"}`,
						}],
					};
				}

				return {
					content: [{
						type: "text",
						text: JSON.stringify({
							status: video.status,
							videoUrl: video.url,
							message: "영상 제작 완료",
						}, null, 2),
					}],
				};
			} catch (error) {
				return {
					content: [{
						type: "text",
						text: `영상 주소 확인 오류: ${String(error)}`,
					}],
				};
			}
		},
	);

	return server;
}

const handler = createMcpHandler(createServer);

export default {
	fetch(
		request: Request,
		env: Env,
		ctx: ExecutionContext,
	) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler<Env>;
