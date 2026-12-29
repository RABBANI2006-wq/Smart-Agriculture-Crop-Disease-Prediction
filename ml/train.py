"""Usage: python ml/train.py PlantVillage-Dataset/raw/color"""
import sys,glob,json,numpy as np,torch,torch.nn as nn
from PIL import Image
torch.manual_seed(1);rng=np.random.default_rng(1)
CLASSES=['healthy','Early_blight','Late_blight','Leaf_Mold']
X,Y,tr=[],[],[]
for k,c in enumerate(CLASSES):
    files=sorted(glob.glob(f'{sys.argv[1]}/Tomato___{c}/*'))
    for i,j in enumerate(rng.permutation(len(files))[:600]):
        X.append(np.asarray(Image.open(files[j]).convert('RGB').resize((64,64),Image.BILINEAR),np.float32)/255);Y.append(k);tr.append(i<480)
X=torch.tensor(np.stack(X)).permute(0,3,1,2)-.5;Y=torch.tensor(Y);tr=torch.tensor(tr)
def block(a,b): return [nn.Conv2d(a,b,3,padding=1),nn.BatchNorm2d(b),nn.ReLU(),nn.MaxPool2d(2)]
net=nn.Sequential(*block(3,16),*block(16,32),*block(32,48),nn.AdaptiveAvgPool2d(1),nn.Flatten(),nn.Linear(48,4))
opt=torch.optim.Adam(net.parameters(),.01);Xt,Yt=X[tr],Y[tr]
sch=torch.optim.lr_scheduler.CosineAnnealingLR(opt,25)
for e in range(25):
    net.train()
    for b in torch.randperm(len(Xt)).split(64):
        x=Xt[b]
        if rng.random()<.5:x=x.flip(3)
        if rng.random()<.5:x=x.flip(2)
        opt.zero_grad();nn.functional.cross_entropy(net(x),Yt[b]).backward();opt.step()
    sch.step()
net.eval()
with torch.no_grad(): pred=net(X[~tr]).argmax(1)
acc=(pred==Y[~tr]).float().mean().item()
# irrigation model: logistic regression on SIMULATED soil data
S=rng.uniform([10,15,20],[80,45,95],(3000,3))
y=((45-S[:,0])*.15+(S[:,1]-30)*.1-(S[:,2]-55)*.03+rng.normal(0,.5,3000)>0).astype(float)
m,sd=S[:2400].mean(0),S[:2400].std(0);A=np.c_[(S-m)/sd,np.ones(3000)];w=np.zeros(4)
for _ in range(3000): w-=.3*A[:2400].T@(1/(1+np.exp(-A[:2400]@w))-y[:2400])/2400
ml_acc=float(((A[2400:]@w>0)==y[2400:]).mean())
layers=[{k:v.tolist() for k,v in l.state_dict().items() if k!='num_batches_tracked'} for l in net if l.state_dict()]
sample=X[~tr][0]
with torch.no_grad(): p=net(sample[None]).softmax(1)[0].tolist()
json.dump({'classes':CLASSES,'layers':layers,'accuracy':acc,'testImages':int((~tr).sum()),
 'parity':{'pixels':((sample+.5)*255).permute(1,2,0).flatten().round().int().tolist(),'probs':p},
 'irrigation':{'mean':m.tolist(),'std':sd.tolist(),'w':w.tolist(),'accuracy':ml_acc}},open('server/model/model.json','w'))
print('leaf CNN accuracy',acc,'irrigation accuracy',ml_acc)
