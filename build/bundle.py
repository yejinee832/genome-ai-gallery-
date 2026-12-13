# 기능별로 나눈 css/js 파일을 다시 한 파일(dist/K-BDS_유전체_AI_갤러리_통합.html)로 합침.
# 개발용 index.html은 파일을 따로 불러오고, 이 한 파일은 메일 첨부나 Downloads 사본용임.
# 쓰는 법: python build/bundle.py   (저장소 맨 위 폴더에서)
import os
rd = lambda p: open(p, 'rb').read().replace(b'\r\n', b'\n')  # 윈도우 줄바꿈(CRLF)도 LF로 읽음
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
order = [x.strip() for x in open(os.path.join(R, 'build', 'parts.txt'), encoding='utf-8') if x.strip()]
L = rd(os.path.join(R, 'index.html')).split(b'\n')
out = []
for line in L:
    if line == b'<link rel="stylesheet" href="css/site.css">':
        out += [b'<style>'] + rd(os.path.join(R, 'css', 'site.css'))[:-1].split(b'\n') + [b'</style>']
    elif line.startswith(b'<script src="js/'):
        f = line[len(b'<script src="'):-len(b'"></script>')].decode()
        body = rd(os.path.join(R, f))[:-1].split(b'\n')  # 파일 끝 줄바꿈 하나만 뺌
        if f == order[1]: out.append(b'<script>')        # 첫 js 파일 앞에서 <script> 열기
        out += body
        if f == order[-1]: out.append(b'</script>')      # 마지막 js 파일 뒤에서 닫기
    else:
        out.append(line)
os.makedirs(os.path.join(R, 'dist'), exist_ok=True)
dst = os.path.join(R, 'dist', 'K-BDS_유전체_AI_갤러리_통합.html')
open(dst, 'wb').write(b'\n'.join(out))
print(dst, os.path.getsize(dst), 'bytes')
