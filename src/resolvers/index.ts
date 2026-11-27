import { getAlumnosCollection, 
    getAsignaturaCollection } from "../config/db";

import { ObjectId, type Collection } from "mongodb";
import type { AlumnoPatchT, AsignaturaPatchT, AlumnoT, AsignaturaT } from "../models/types";


const checkAsignaturasExisten=async(asignaturas:ObjectId[])=>{
    const collection=getAsignaturaCollection();
    const asignaturasQueEXisten=await collection.find({_id:{$in: asignaturas}}).toArray();
    if(asignaturasQueEXisten.length !== asignaturas.length){
        throw new Error("Algunas asignaturas no existen")
    }
}

const checkAlumnosExisten=async(alumnos:ObjectId[])=>{
    const collection=getAlumnosCollection();
    const alumnosQueExisten= await collection.find({_id:{$in:alumnos}}).toArray();
    if(alumnosQueExisten.length !== alumnos.length){
        throw new Error("Algunos alumnos no existen")
    }
}



export const resolvers = {
    Query:{
        asignaturas: async () => {
            const collection = getAsignaturaCollection();
            return await collection.find().toArray();
        },
        asignatura: async (_:unknown, args:{id:string})=>{
            const id= new ObjectId(args.id);
            const collection=getAsignaturaCollection();
            return collection.findOne({_id:id});
        },
        asignaturasPorCurso: async (_:unknown, args:{curso:number})=>{
            const collection = getAsignaturaCollection();

            return await collection.find({
                curso: args.curso
            }).toArray();
        },
        alumnos: async ()=>{
            const collection= getAlumnosCollection();
            return await collection.find().toArray();
        },
        alumno: async (_:unknown, args:{id:string})=>{
            const collection= getAlumnosCollection();
            return await collection.findOne({_id: new ObjectId(args.id)})
        },
        alumnosPorEdad: async (_:unknown, args:{edad:number})=>{
            const collection = getAlumnosCollection();
            return await collection.find({edad: args.edad}).toArray();
        },
        alumnosPorAsignatura: async (_:unknown, args:{asignaturaId: string})=>{
            const id = new ObjectId(args.asignaturaId);
            const collection = getAlumnosCollection();

            return await collection.find({asignaturas: id}).toArray();
        },
        asignaturasPorAlumno: async (_:unknown, args:{alumnoId: string})=>{
            const id=new ObjectId(args.alumnoId);
            const collection=getAlumnosCollection();
            return collection.findOne({_id:id});
        }
        

    },
    Mutation:{
        //crearAlumno(input: AlumnoInput!): AlumnoT
        crearAlumno: async(_:unknown, args:{ input : AlumnoT})=>{
            const collection= getAlumnosCollection();
            const nuevoAlumno: AlumnoT={
                ...args.input,
                asignaturas:args.input.asignaturas.map(idAlumno=> new ObjectId(idAlumno))
            }

            await checkAlumnosExisten(nuevoAlumno.asignaturas as ObjectId[]);

            const insertado= await collection.insertOne(nuevoAlumno);
            const nuevoAlumnoConID = await collection.findOne({
                _id:insertado.insertedId
            });

            return nuevoAlumnoConID;
        },
        actualizarAlumno: async(_:unknown, args:{id: string,input: AlumnoPatchT})=>{
            const collection=getAlumnosCollection();
              const id = new ObjectId(args.id);
            if(args.input.asignaturas){
                await checkAlumnosExisten(args.input.asignaturas.map(idecito=>new ObjectId(idecito)))
            }
            return await collection.findOneAndUpdate(
                { _id: id },
                { $set: args.input.asignaturas ? {
                    ...args.input,
                    cast: args.input.asignaturas.map(idsito=>new ObjectId(idsito))
                } : args.input },
                { returnDocument: "after" }
            );
        },
        eliminarAlumno: async (_: unknown, args: { id: string }) => {
            const collection = getAlumnosCollection();
            const asignaturasColletion = getAsignaturaCollection();
            const id = new ObjectId(args.id);
            
            const asignaturas= await asignaturasColletion.find({alumnos:id}).toArray();
            
            const promesas=[];
            asignaturas.forEach(asignatura => {
                promesas.push(asignaturasColletion.findOneAndUpdate(
                        { _id: asignatura._id },
                        { $set: {
                             alumnos: asignatura.alumnos.filter(
                                idAlumno => idAlumno.toString()!==id.toString()
                        ) 
                    } }
                ));
            });  
            
            await Promise.all(promesas);

            return await collection.findOneAndDelete({ _id: id });
        },
        crearAsignatura: async(_:unknown, args:{ input : AsignaturaT})=>{
            const collection = getAsignaturaCollection();
            const insertado = await collection.insertOne(args.input);
            return await collection.findOne({_id: insertado.insertedId});
        },
        actualizarAsignatura: async (_:unknown, args: { id: string, input: AsignaturaPatchT}) => {
            const collection = getAsignaturaCollection();

            return await collection.findOneAndUpdate(
                {_id: new ObjectId(args.id)},
                { $set: args.input},
                { returnDocument: "after"}
            )
        },

        eliminarAsignatura: async(_:unknown, args:{id:string})=>{
            const collection=getAsignaturaCollection();
            const alumnosCollection = getAlumnosCollection();
            const id= new ObjectId(args.id);
            const alumnos= await alumnosCollection.find({asignaturas:id}).toArray();

            const promesas = [];

            alumnos.forEach(alumno=>{
                promesas.push(alumnosCollection.findOneAndUpdate(
                    {_id:alumno._id},
                    {$set:{
                        asignaturas:alumno.asignaturas.filter(
                            idAsignatura=>idAsignatura.toString() !== id.toString()
                        )
                    }}
                ));
            });

            await Promise.all(promesas);
            return await collection.findOneAndDelete({_id:id});

        },
       

        matricularAlumno: async (_:unknown, args:{alumnoId: string, asignaturaId: string})=>{
            const alumnos= getAlumnosCollection();
            const asignaturas= getAsignaturaCollection();

            const alumnoId= new ObjectId(args.alumnoId);
            const asignaturaId= new ObjectId(args.asignaturaId);

            const alumno = await alumnos.findOne({ _id: alumnoId });
            const asignatura = await asignaturas.findOne({ _id: asignaturaId });

            if (!alumno || !asignatura) {
                return null;
            }

        },
        desmatricularAlumno: async (_:unknown, args:{alumnoId:string, asignaturaId: string})=>{
            const alumnos=getAlumnosCollection();
            const asignaturas= getAsignaturaCollection();
            const alumnoId= new ObjectId(args.alumnoId);
            const asignaturaId= new ObjectId(args.alumnoId);
            const alumno= await alumnos.findOne({_id: alumnoId});
            const asignatura= await asignaturas.findOne({_id: asignaturaId});

            if(!alumno || !asignatura){return null;}

           
            await asignaturas.findOneAndUpdate(
                { _id: asignaturaId },
                { $set: {
                    alumnos: asignatura.alumnos.filter(
                        id => id.toString() !== alumnoId.toString()
                    )
                }}
            );

        return await alumnos.findOneAndUpdate(
            { _id: alumnoId },
            {    $set: {
                asignaturas: alumno.asignaturas.filter(
                    id => id.toString() !== asignaturaId.toString()
                )
            }},
            { returnDocument: "after" }
        );
        },

    
    },

    AsignaturaT: {
        id: (parent: AsignaturaT) => {
            return parent._id?.toString();
        }
    }
            
};