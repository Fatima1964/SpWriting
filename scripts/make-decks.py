"""Regenerate teacher PowerPoints. Requires python-pptx and Pillow."""
import json
from io import BytesIO
from pathlib import Path
from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.util import Inches, Pt

root = Path(__file__).resolve().parents[1]
lessons = json.loads((root/'server/lessons.json').read_text())
steps = json.loads((root/'server/steps.json').read_text())
out = root/'server/decks'
out.mkdir(exist_ok=True)

def color(value):
    return RGBColor.from_string(value)

def box(slide, x, y, w, h, fill):
    shape = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(x), Inches(y), Inches(w), Inches(h))
    shape.fill.solid()
    shape.fill.fore_color.rgb = color(fill)
    shape.line.fill.background()
    return shape

def text(slide, x, y, w, h, message, size, fill='213C33', bold=False):
    frame = slide.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h)).text_frame
    frame.word_wrap = True
    for n, line in enumerate(message.split('\n')):
        p = frame.paragraphs[0] if n == 0 else frame.add_paragraph()
        p.text = line
        p.font.name, p.font.size, p.font.bold = 'Aptos', Pt(size), bold
        p.font.color.rgb = color(fill)
        p.space_after = Pt(5)
    return frame

for lesson in lessons:
    deck = Presentation()
    deck.slide_width, deck.slide_height = Inches(13.333), Inches(7.5)
    def slide(kicker, heading, lead, body, notes='', illustration=False):
        page = deck.slides.add_slide(deck.slide_layouts[6])
        box(page,0,0,13.333,7.5,'FFFCF4')
        box(page,0,0,13.333,.13,'18614A')
        text(page,.65,.38,12,.43,kicker,16,'336F54',True)
        text(page,.65,.98,12,1.08,heading,37,bold=True)
        text(page,.65,2.07,12.0,1.0,lead,23,'365249')
        width = 7.15 if illustration else 12
        box(page,.65,3.28,width,3.42,'EDF2E7')
        text(page,.90,3.48,width-.5,2.97,body,20 if len(body)<420 else 17)
        if illustration:
            with Image.open(root/'public/art'/('%02d.webp'%lesson['id'])) as im:
                data=BytesIO()
                im.convert('RGB').save(data,'JPEG',quality=84)
                data.seek(0)
                page.shapes.add_picture(data,Inches(8.05),Inches(3.38),width=Inches(4.56))
        text(page,.65,7.02,11,.32,'Paragraph Studio  /  Grade 6 ESL  /  Mission %02d'%lesson['id'],12,'51675D')
        text(page,12.05,7.02,.8,.32,str(len(deck.slides)),12,'51675D')
        page.notes_slide.notes_text_frame.text = notes or lesson['goal']
    slide(lesson['band'],lesson['title'],lesson['goal'],lesson['prompt']+'\n\nWords to try: '+', '.join(lesson['bank']),illustration=True)
    if lesson['id'] == 1:
        slide('Paragraph basics','What is a paragraph?','A paragraph is a group of sentences about one main idea.','Topic sentence: Introduce your idea.\nSupporting sentences: Add details or examples.\nClosing sentence: Bring the idea to an end.',illustration=True)
    if lesson['source']:
        slide('Before you write','Read the source','Keep the source nearby as you write.',lesson['source'])
    for idx, step in enumerate(steps):
        ex=lesson[step['key']]
        if isinstance(ex,list):
            ex=' • '.join(ex)
        slide('Writing process  /  Step '+str(idx+1),step['name']+'  /  '+step['short'],step['teach'],ex,step['task']+'\nLanguage support: '+lesson['frame'])
    for idx,p in enumerate(lesson['practice']):
        slide('Guided practice '+str(idx+1),'Try it',p['q'],'\n'.join(chr(65+n)+'.  '+opt for n,opt in enumerate(p['options']))+'\n\nHint: '+p['hint'],'Answer: '+p['options'][p['correct']]+'. '+p['hint'])
    slide('Teacher checkpoint','Exit ticket',lesson['exit'],'Check your response:\n'+'\n'.join('• '+item for item in lesson['exitCriteria']),'Review all three criteria, give feedback, then release the independent mission or return the exit ticket for revision.')
    q=lesson['quiz']
    slide('Quick quiz','Check what you learned',q['q'],'\n'.join(chr(65+n)+'.  '+opt for n,opt in enumerate(q['options'])),'Answer: '+q['options'][q['correct']]+'. '+q['hint'])
    slide('After teacher approval','Independent mission',lesson['missionTask'],lesson['missionPassage'] or 'Brainstorm, plan, draft, revise, edit, and publish a new paragraph in your own words.','Assess the final paragraph:\n'+'\n'.join(lesson['lookFor']))
    deck.save(out/(str(lesson['id'])+'.pptx'))

