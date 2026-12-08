# 예시 값이다. 실제 학교 시험일이 아니다.
# 렌더: manim --resolution 1080,1920 --fps 30 dday_short_template.py DdayShort
from manim import *

config.pixel_width = 1080
config.pixel_height = 1920
config.frame_width = 9
config.frame_height = 16
config.frame_rate = 30
config.background_color = "#0B2A3F"

NAVY = "#0B2A3F"
GOLD = "#E6C27A"
MINT = "#4ECDC4"
INK = "#F7F4EC"
FONT = "Noto Sans CJK KR"

SCHOOL = "예시중 2학년"
EXAM = "예시 기말"
STATUS = "countdown"
DAYS = 12
SCOPE = "이차함수"
SCOPE_LATEX = "y=ax^{2}+bx+c"
CHEER = "기본 문제부터 손으로 풀어 보자."
SCHEDULE = ["12월 20일 (토) 수학", "12월 21일 (일) 영어"]
SHOW_ACADEMY = False


def fit(text, font_size, width=7.6, color=INK):
    mob = Text(str(text) if str(text) else " ", font=FONT, font_size=font_size, color=color)
    if mob.width > width:
        mob.scale_to_fit_width(width)
    return mob


def brand_mark():
    rule = Line(UP * 0.46, DOWN * 0.46, color=GOLD, stroke_width=8)
    name = Text("모세수학", font=FONT, font_size=30, color=GOLD)
    tag = Text("길이 열리고, 꿈이 보인다!", font=FONT, font_size=16, color=MINT)
    words = VGroup(name, tag).arrange(DOWN, aligned_edge=LEFT, buff=0.06)
    mark = VGroup(rule, words).arrange(RIGHT, buff=0.16, aligned_edge=UP)
    mark.to_corner(UR, buff=0.38)
    return mark


def academy_mark():
    if not SHOW_ACADEMY:
        return None
    return None


def countdown():
    if STATUS == "today":
        return fit("오늘 시험!", 78, color=GOLD)
    if STATUS == "done":
        return fit("시험 끝", 78, color=MINT)
    label = Text("D-", font=FONT, font_size=84, color=MINT)
    number = Text(str(int(DAYS)), font=FONT, font_size=150, color=GOLD)
    group = VGroup(label, number).arrange(RIGHT, buff=0.08, aligned_edge=DOWN)
    if group.width > 7.6:
        group.scale_to_fit_width(7.6)
    return group


class DdayShort(Scene):
    def construct(self):
        self.camera.background_color = NAVY
        brand = brand_mark()
        self.add(brand)

        header = VGroup(
            fit(SCHOOL, 46),
            fit(EXAM, 36, color=MINT),
        ).arrange(DOWN, buff=0.12)
        hero = countdown()
        pieces = [header, hero]
        rows = None
        if SCHEDULE:
            rows = VGroup(*[fit(line, 30) for line in list(SCHEDULE)[:4]]).arrange(
                DOWN, aligned_edge=LEFT, buff=0.14
            )
            pieces.append(rows)
        scope_title = fit("수학 범위", 28, color=MINT)
        scope_body = fit(SCOPE or "범위 확인", 34)
        block_items = [scope_title, scope_body]
        if SCOPE_LATEX:
            formula = MathTex(SCOPE_LATEX, color=GOLD).scale(1.1)
            if formula.width > 7.4:
                formula.scale_to_fit_width(7.4)
            block_items.append(formula)
        block = VGroup(*block_items).arrange(DOWN, buff=0.14)
        cheer = fit(CHEER, 36, color=GOLD)
        pieces.extend([block, cheer])

        body = VGroup(*pieces).arrange(DOWN, buff=0.36)
        if body.width > 8.0:
            body.scale_to_fit_width(8.0)
        if body.height > 12.0:
            body.scale_to_fit_height(12.0)
        body.move_to(DOWN * 0.45)
        if body.get_top()[1] > 5.5:
            body.shift(DOWN * (body.get_top()[1] - 5.5))
        body.set_x(0)

        self.play(FadeIn(header, shift=UP * 0.12), run_time=0.7)
        self.wait(0.8)
        self.play(FadeIn(hero, scale=0.94), run_time=0.7)
        self.wait(2.8)
        if rows is not None:
            self.play(FadeIn(rows, lag_ratio=0.12), run_time=0.9)
            self.wait(1.2)
        self.play(FadeIn(block), run_time=0.8)
        self.wait(2.2)
        self.play(FadeIn(cheer, shift=UP * 0.08), run_time=0.6)
        self.wait(2.6)
        mark = academy_mark()
        if mark is not None:
            self.play(FadeIn(mark), run_time=0.4)
            self.wait(0.8)
        self.wait(4.2)
